import { Queue } from "bullmq";

import type { LeadCreateInput } from "../../modules/leads/leads.schema.js";
import { redis } from "../redis/client.js";

const retryOptions = {
  attempts: 5,
  backoff: { type: "exponential" as const, delay: 1_000 },
  removeOnComplete: true,
  removeOnFail: true,
};

export const leadIndexingQueueName = "lead-indexing";
export const bulkLeadImportQueueName = "bulk-lead-import";
export const leadAssignmentNotificationQueueName = "lead-assignment-notification";
export const followUpReminderQueueName = "follow-up-reminder";
export const analyticsProcessingQueueName = "analytics-processing";

export interface OutboxJob {
  outboxEventId: string;
}

export interface BulkLeadImportJob {
  importBatchId: string;
  organizationId: string;
  userId: string;
  leads: LeadCreateInput[];
}

export const leadIndexingQueue = new Queue<OutboxJob>(leadIndexingQueueName, {
  connection: redis,
  defaultJobOptions: retryOptions,
});

export const bulkLeadImportQueue = new Queue<BulkLeadImportJob>(
  bulkLeadImportQueueName,
  {
    connection: redis,
    defaultJobOptions: {
      ...retryOptions,
      attempts: 3,
      removeOnComplete: { age: 86_400, count: 1_000 },
      removeOnFail: { age: 604_800, count: 5_000 },
    },
  },
);

export const leadAssignmentNotificationQueue = new Queue<OutboxJob>(
  leadAssignmentNotificationQueueName,
  { connection: redis, defaultJobOptions: retryOptions },
);

export const followUpReminderQueue = new Queue<OutboxJob>(
  followUpReminderQueueName,
  { connection: redis, defaultJobOptions: retryOptions },
);

export const analyticsProcessingQueue = new Queue<OutboxJob>(
  analyticsProcessingQueueName,
  { connection: redis, defaultJobOptions: retryOptions },
);

export const allQueues = [
  leadIndexingQueue,
  bulkLeadImportQueue,
  leadAssignmentNotificationQueue,
  followUpReminderQueue,
  analyticsProcessingQueue,
];
