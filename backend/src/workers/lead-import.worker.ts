import { Worker } from "bullmq";

import { logger } from "../common/logger.js";
import {
  allQueues,
  bulkLeadImportQueueName,
} from "../infrastructure/queues/queues.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { redis } from "../infrastructure/redis/client.js";
import { processLeadImportJob } from "../modules/leads/leads.service.js";
import type { BulkLeadImportJob } from "../infrastructure/queues/queues.js";
import { registerWorkerShutdown } from "./worker-lifecycle.js";

const worker = new Worker<BulkLeadImportJob>(
  bulkLeadImportQueueName,
  (job) => processLeadImportJob(job.data),
  { connection: redis, concurrency: 1 },
);
const resources = [
  { name: "Bulk import worker", close: () => worker.close() },
  ...allQueues.map((queue) => ({
    name: `BullMQ queue ${queue.name}`,
    close: () => queue.close(),
  })),
  { name: "PostgreSQL", close: () => prisma.$disconnect() },
  { name: "Redis", close: () => redis.quit() },
];

worker.on("completed", (job, result) => {
  logger.info(
    { jobId: job.id, importedCount: result.importedCount },
    "Lead import completed",
  );
});
worker.on("failed", (job, error) => {
  logger.error({ jobId: job?.id, err: error }, "Lead import failed");
});
worker.on("error", (error) => {
  logger.error({ err: error }, "Lead import worker error");
});

registerWorkerShutdown("lead-import", resources);
logger.info("Lead import worker started");
