import { randomUUID } from "node:crypto";

import { prisma } from "../infrastructure/database/prisma.js";

export function findDueFollowUps(now: Date, limit: number) {
  return prisma.followUp.findMany({
    where: {
      status: "PENDING",
      dueAt: { lte: now },
      reminderSentAt: null,
    },
    select: { id: true, organizationId: true },
    orderBy: [{ dueAt: "asc" }, { id: "asc" }],
    take: limit,
  });
}

export function enqueueFollowUpReminder(
  organizationId: string,
  followUpId: string,
  now: Date,
) {
  return prisma.$transaction(async (transaction) => {
    const claimed = await transaction.followUp.updateMany({
      where: {
        id: followUpId,
        organizationId,
        status: "PENDING",
        dueAt: { lte: now },
        reminderSentAt: null,
      },
      data: { reminderSentAt: now },
    });
    if (claimed.count !== 1) return false;

    await transaction.outboxEvent.create({
      data: {
        id: randomUUID(),
        organizationId,
        aggregateType: "follow_up",
        aggregateId: followUpId,
        eventType: "notification.follow_up_reminder",
        payload: { followUpId },
      },
    });
    return true;
  });
}
