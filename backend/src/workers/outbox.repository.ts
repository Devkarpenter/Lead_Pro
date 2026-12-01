import { prisma } from "../infrastructure/database/prisma.js";

export function findPendingLeadOutboxEvents(now: Date, limit: number) {
  return prisma.outboxEvent.findMany({
    where: {
      aggregateType: "lead",
      eventType: { in: ["lead.upserted", "lead.deleted"] },
      processedAt: null,
      availableAt: { lte: now },
    },
    select: { id: true, attempts: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit,
  });
}

export function findPendingOutboxEventsByTypes(
  eventTypes: string[],
  now: Date,
  limit: number,
) {
  return prisma.outboxEvent.findMany({
    where: {
      eventType: { in: eventTypes },
      processedAt: null,
      availableAt: { lte: now },
    },
    select: { id: true, eventType: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit,
  });
}

export function findOutboxEvent(id: string) {
  return prisma.outboxEvent.findUnique({
    where: { id },
  });
}

export function markOutboxEventProcessed(id: string, processedAt: Date) {
  return prisma.outboxEvent.updateMany({
    where: { id, processedAt: null },
    data: { processedAt, lastError: null },
  });
}

export function recordOutboxEventFailure(
  id: string,
  errorMessage: string,
  availableAt: Date,
) {
  return prisma.outboxEvent.updateMany({
    where: { id, processedAt: null },
    data: {
      attempts: { increment: 1 },
      lastError: errorMessage.slice(0, 2_000),
      availableAt,
    },
  });
}

