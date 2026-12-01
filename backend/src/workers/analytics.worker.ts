import { Worker, type Job } from "bullmq";

import { logger } from "../common/logger.js";
import {
  allQueues,
  analyticsProcessingQueue,
  analyticsProcessingQueueName,
  type OutboxJob,
} from "../infrastructure/queues/queues.js";
import { redis } from "../infrastructure/redis/client.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { processAnalyticsOutboxEvent } from "../modules/analytics/analytics.service.js";
import { registerWorkerShutdown } from "./worker-lifecycle.js";

async function startAnalyticsWorker() {
  await analyticsProcessingQueue.setGlobalConcurrency(1);
  const worker = new Worker<OutboxJob>(
    analyticsProcessingQueueName,
    (job: Job<OutboxJob>) =>
      processAnalyticsOutboxEvent(job.data.outboxEventId),
    { connection: redis, concurrency: 1 },
  );

  worker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, err: error }, "Analytics job failed");
  });
  worker.on("error", (error) => {
    logger.error({ err: error }, "Analytics worker error");
  });

  registerWorkerShutdown("analytics", [
    { name: "Analytics worker", close: () => worker.close() },
    ...allQueues.map((queue) => ({
      name: `BullMQ queue ${queue.name}`,
      close: () => queue.close(),
    })),
    { name: "PostgreSQL", close: () => prisma.$disconnect() },
    { name: "Redis", close: () => redis.quit() },
  ]);
  logger.info("Analytics worker started");
}

void startAnalyticsWorker().catch(async (error: unknown) => {
  logger.fatal({ err: error }, "Failed to start analytics worker");
  await Promise.allSettled([
    ...allQueues.map((queue) => queue.close()),
    prisma.$disconnect(),
    redis.quit(),
  ]);
  process.exitCode = 1;
});
