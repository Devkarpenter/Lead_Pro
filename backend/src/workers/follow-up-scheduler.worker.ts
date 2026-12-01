import { logger } from "../common/logger.js";
import { prisma } from "../infrastructure/database/prisma.js";
import {
  enqueueFollowUpReminder,
  findDueFollowUps,
} from "./follow-up-scheduler.repository.js";
import { registerWorkerShutdown } from "./worker-lifecycle.js";

let scanning = false;

async function enqueueDueFollowUps() {
  if (scanning) return;
  scanning = true;
  try {
    const dueFollowUps = await findDueFollowUps(new Date(), 100);
    for (const followUp of dueFollowUps) {
      await enqueueFollowUpReminder(
        followUp.organizationId,
        followUp.id,
        new Date(),
      );
    }
  } catch (error) {
    logger.error({ err: error }, "Failed to schedule due follow-up reminders");
  } finally {
    scanning = false;
  }
}

const pollTimer = setInterval(() => void enqueueDueFollowUps(), 30_000);
void enqueueDueFollowUps();

registerWorkerShutdown("follow-up-scheduler", [
  {
    name: "Follow-up scheduler interval",
    close: async () => clearInterval(pollTimer),
  },
  { name: "PostgreSQL", close: () => prisma.$disconnect() },
]);

logger.info("Follow-up reminder scheduler started");
