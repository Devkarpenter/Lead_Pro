import { Worker, type Job } from "bullmq";

import { logger } from "../common/logger.js";
import {
  elasticsearch,
  ensureLeadsIndex,
} from "../infrastructure/elasticsearch/lead-index.js";
import {
  allQueues,
  analyticsProcessingQueue,
  followUpReminderQueue,
  leadAssignmentNotificationQueue,
  leadIndexingQueue,
  leadIndexingQueueName,
  type OutboxJob,
} from "../infrastructure/queues/queues.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { redis } from "../infrastructure/redis/client.js";
import { deleteLeadDocument, indexLeadById } from "../modules/search/search.service.js";
import {
  findOutboxEvent,
  findPendingLeadOutboxEvents,
  findPendingOutboxEventsByTypes,
  markOutboxEventProcessed,
  recordOutboxEventFailure,
} from "./outbox.repository.js";
import {
  closeWorkerResources,
  registerWorkerShutdown,
} from "./worker-lifecycle.js";

async function processOutboxEvent(job: Job<OutboxJob>) {
  const event = await findOutboxEvent(job.data.outboxEventId);
  if (!event || event.processedAt) return;
  if (event.availableAt.getTime() > Date.now()) return;

  try {
    if (event.aggregateType !== "lead") {
      throw new Error(`Unsupported outbox aggregate type: ${event.aggregateType}`);
    }

    if (event.eventType === "lead.deleted") {
      await deleteLeadDocument(event.aggregateId);
    } else if (event.eventType === "lead.upserted") {
      await indexLeadById(event.organizationId, event.aggregateId);
    } else {
      throw new Error(`Unsupported lead outbox event type: ${event.eventType}`);
    }

    await markOutboxEventProcessed(event.id, new Date());
  } catch (error) {
    const attempts = event.attempts + 1;
    const retryDelay = Math.min(60_000, 1_000 * 2 ** Math.min(attempts - 1, 6));
    const errorMessage =
      error instanceof Error ? error.message : "Unknown outbox processing error";
    await recordOutboxEventFailure(
      event.id,
      errorMessage,
      new Date(Date.now() + retryDelay),
    );
    throw error;
  }
}

async function dispatchPendingEvents() {
  const [leadEvents, notificationEvents, analyticsEvents] = await Promise.all([
    findPendingLeadOutboxEvents(new Date(), 100),
    findPendingOutboxEventsByTypes(
      ["notification.lead_assigned", "notification.follow_up_reminder"],
      new Date(),
      100,
    ),
    findPendingOutboxEventsByTypes(
      ["analytics.organization_refresh"],
      new Date(),
      100,
    ),
  ]);
  await Promise.all(
    leadEvents.map((event) =>
      leadIndexingQueue.add(
        "index-lead",
        { outboxEventId: event.id },
        { jobId: `lead-outbox-${event.id}` },
      ),
    ),
  );
  await Promise.all(
    notificationEvents.map((event) => {
      const queue =
        event.eventType === "notification.lead_assigned"
          ? leadAssignmentNotificationQueue
          : followUpReminderQueue;
      return queue.add(
        "create-notification",
        { outboxEventId: event.id },
        { jobId: `notification-outbox-${event.id}` },
      );
    }),
  );
  await Promise.all(
    analyticsEvents.map((event) =>
      analyticsProcessingQueue.add(
        "refresh-organization-analytics",
        { outboxEventId: event.id },
        { jobId: `analytics-outbox-${event.id}` },
      ),
    ),
  );
}

async function startOutboxWorker() {
  await ensureLeadsIndex();
  await leadIndexingQueue.setGlobalConcurrency(1);
  const worker = new Worker<OutboxJob>(
    leadIndexingQueueName,
    processOutboxEvent,
    { connection: redis, concurrency: 1 },
  );

  worker.on("failed", (job, error) => {
    logger.error(
      { jobId: job?.id, err: error },
      "Lead outbox indexing job failed",
    );
  });
  worker.on("error", (error) => {
    logger.error({ err: error }, "Lead outbox worker error");
  });

  let activePoll: Promise<void> | undefined;
  const poll = () => {
    if (activePoll) return activePoll;
    activePoll = (async () => {
      try {
        await dispatchPendingEvents();
      } catch (error) {
        logger.error({ err: error }, "Failed to dispatch pending lead outbox events");
      }
    })().finally(() => {
      activePoll = undefined;
    });
    return activePoll;
  };
  const pollTimer = setInterval(() => void poll(), 1_000);
  void poll();

  registerWorkerShutdown("lead-outbox", [
    {
      name: "Outbox poll timer",
      close: async () => {
        clearInterval(pollTimer);
        await activePoll;
      },
    },
    { name: "Lead indexing worker", close: () => worker.close() },
    ...allQueues.map((queue) => ({
      name: `BullMQ queue ${queue.name}`,
      close: () => queue.close(),
    })),
    { name: "PostgreSQL", close: () => prisma.$disconnect() },
    { name: "Elasticsearch", close: () => elasticsearch.close() },
    { name: "Redis", close: () => redis.quit() },
  ]);
  logger.info("Lead outbox worker started");
}

void startOutboxWorker().catch(async (error: unknown) => {
  logger.fatal({ err: error }, "Failed to start lead outbox worker");
  await closeWorkerResources([
    ...allQueues.map((queue) => ({
      name: `BullMQ queue ${queue.name}`,
      close: () => queue.close(),
    })),
    { name: "PostgreSQL", close: () => prisma.$disconnect() },
    { name: "Elasticsearch", close: () => elasticsearch.close() },
    { name: "Redis", close: () => redis.quit() },
  ]);
  process.exitCode = 1;
});

