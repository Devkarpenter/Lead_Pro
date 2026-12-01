import { Worker, type Job } from "bullmq";

import { logger } from "../common/logger.js";
import {
  allQueues,
  followUpReminderQueueName,
  leadAssignmentNotificationQueueName,
  type OutboxJob,
} from "../infrastructure/queues/queues.js";
import { redis } from "../infrastructure/redis/client.js";
import { processNotificationOutboxEvent } from "../modules/notifications/notification.service.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { registerWorkerShutdown } from "./worker-lifecycle.js";

const assignmentWorker = new Worker<OutboxJob>(
  leadAssignmentNotificationQueueName,
  (job: Job<OutboxJob>) =>
    processNotificationOutboxEvent(job.data.outboxEventId, "notification.lead_assigned"),
  { connection: redis, concurrency: 5 },
);
const followUpWorker = new Worker<OutboxJob>(
  followUpReminderQueueName,
  (job: Job<OutboxJob>) =>
    processNotificationOutboxEvent(
      job.data.outboxEventId,
      "notification.follow_up_reminder",
    ),
  { connection: redis, concurrency: 5 },
);

for (const worker of [assignmentWorker, followUpWorker]) {
  worker.on("failed", (job, error) => {
    logger.error(
      { jobId: job?.id, err: error },
      "Notification worker job failed",
    );
  });
  worker.on("error", (error) => {
    logger.error({ err: error }, "Notification worker error");
  });
}

registerWorkerShutdown("notifications", [
  { name: "Lead assignment notification worker", close: () => assignmentWorker.close() },
  { name: "Follow-up reminder worker", close: () => followUpWorker.close() },
  ...allQueues.map((queue) => ({
    name: `BullMQ queue ${queue.name}`,
    close: () => queue.close(),
  })),
  { name: "PostgreSQL", close: () => prisma.$disconnect() },
  { name: "Redis", close: () => redis.quit() },
]);

logger.info("Notification and follow-up reminder workers started");
