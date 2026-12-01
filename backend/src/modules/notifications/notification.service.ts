import { z } from "zod";

import { prisma } from "../../infrastructure/database/prisma.js";
import {
  findOutboxEvent,
  markOutboxEventProcessed,
  recordOutboxEventFailure,
} from "../../workers/outbox.repository.js";

const leadAssignmentPayloadSchema = z.object({
  leadId: z.uuid(),
  recipientUserId: z.uuid(),
});

const followUpPayloadSchema = z.object({
  followUpId: z.uuid(),
});

async function createLeadAssignmentNotification(
  outboxEventId: string,
  organizationId: string,
  payload: unknown,
) {
  const parsed = leadAssignmentPayloadSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Invalid lead-assignment notification payload.");

  await prisma.$transaction(async (transaction) => {
    const [lead, member] = await Promise.all([
      transaction.lead.findFirst({
        where: { id: parsed.data.leadId, organizationId },
        select: { firstName: true, lastName: true },
      }),
      transaction.organizationMember.findFirst({
        where: {
          organizationId,
          userId: parsed.data.recipientUserId,
          isActive: true,
          user: { is: { isActive: true, deletedAt: null } },
        },
        select: { userId: true },
      }),
    ]);
    if (!lead || !member) return;

    await transaction.notification.upsert({
      where: { id: outboxEventId },
      create: {
        id: outboxEventId,
        organizationId,
        recipientUserId: member.userId,
        type: "LEAD_ASSIGNED",
        title: "A lead was assigned to you",
        body: `${lead.firstName} ${lead.lastName} was assigned to you.`,
      },
      update: {},
    });
  });
}

async function createFollowUpReminderNotification(
  outboxEventId: string,
  organizationId: string,
  payload: unknown,
) {
  const parsed = followUpPayloadSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Invalid follow-up reminder payload.");

  await prisma.$transaction(async (transaction) => {
    const followUp = await transaction.followUp.findFirst({
      where: {
        id: parsed.data.followUpId,
        organizationId,
        status: "PENDING",
        dueAt: { lte: new Date() },
      },
      select: {
        title: true,
        assignedToUserId: true,
      },
    });
    if (!followUp) return;

    const member = await transaction.organizationMember.findFirst({
      where: {
        organizationId,
        userId: followUp.assignedToUserId,
        isActive: true,
        user: { is: { isActive: true, deletedAt: null } },
      },
      select: { userId: true },
    });
    if (!member) return;

    await transaction.notification.upsert({
      where: { id: outboxEventId },
      create: {
        id: outboxEventId,
        organizationId,
        recipientUserId: member.userId,
        type: "FOLLOW_UP_REMINDER",
        title: "A follow-up is due",
        body: `${followUp.title} is due.`,
      },
      update: {},
    });
  });
}

export async function processNotificationOutboxEvent(
  outboxEventId: string,
  expectedEventType: "notification.lead_assigned" | "notification.follow_up_reminder",
) {
  const event = await findOutboxEvent(outboxEventId);
  if (!event || event.processedAt) return;
  if (event.availableAt.getTime() > Date.now()) return;

  try {
    if (event.eventType !== expectedEventType) {
      throw new Error(`Unexpected notification outbox event: ${event.eventType}`);
    }

    if (event.eventType === "notification.lead_assigned") {
      await createLeadAssignmentNotification(
        event.id,
        event.organizationId,
        event.payload,
      );
    } else {
      await createFollowUpReminderNotification(
        event.id,
        event.organizationId,
        event.payload,
      );
    }
    await markOutboxEventProcessed(event.id, new Date());
  } catch (error) {
    const attempts = event.attempts + 1;
    const retryDelay = Math.min(60_000, 1_000 * 2 ** Math.min(attempts - 1, 6));
    const errorMessage =
      error instanceof Error ? error.message : "Unknown notification processing error";
    await recordOutboxEventFailure(
      event.id,
      errorMessage,
      new Date(Date.now() + retryDelay),
    );
    throw error;
  }
}
