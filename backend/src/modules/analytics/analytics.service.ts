import { LeadStatus } from "../../generated/prisma/enums.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import { redis } from "../../infrastructure/redis/client.js";
import {
  findOutboxEvent,
  markOutboxEventProcessed,
  recordOutboxEventFailure,
} from "../../workers/outbox.repository.js";

export async function processAnalyticsOutboxEvent(outboxEventId: string) {
  const event = await findOutboxEvent(outboxEventId);
  if (!event || event.processedAt) return;
  if (
    event.eventType !== "analytics.organization_refresh" ||
    event.aggregateType !== "organization"
  ) {
    throw new Error("Unexpected analytics outbox event.");
  }
  if (event.availableAt.getTime() > Date.now()) return;

  try {
    const groupedLeads = await prisma.lead.groupBy({
      by: ["status"],
      where: { organizationId: event.organizationId },
      _count: { _all: true },
    });
    const counts: Record<string, number> = {};
    for (const group of groupedLeads) counts[group.status] = group._count._all;

    const totalLeads = Object.values(counts).reduce(
      (total, count) => total + count,
      0,
    );
    const convertedLeads = counts[LeadStatus.CONVERTED] ?? 0;
    const analytics = {
      totalLeads,
      newLeads: counts[LeadStatus.NEW] ?? 0,
      activeLeads:
        (counts[LeadStatus.CONTACTED] ?? 0) +
        (counts[LeadStatus.QUALIFIED] ?? 0),
      convertedLeads,
      conversionRate:
        totalLeads === 0 ? 0 : (convertedLeads / totalLeads) * 100,
      statusCounts: counts,
      calculatedAt: new Date().toISOString(),
    };

    await redis.set(
      `leadsphere:analytics:${event.organizationId}`,
      JSON.stringify(analytics),
    );
    await markOutboxEventProcessed(event.id, new Date());
  } catch (error) {
    const attempts = event.attempts + 1;
    const retryDelay = Math.min(60_000, 1_000 * 2 ** Math.min(attempts - 1, 6));
    const errorMessage =
      error instanceof Error ? error.message : "Unknown analytics processing error";
    await recordOutboxEventFailure(
      event.id,
      errorMessage,
      new Date(Date.now() + retryDelay),
    );
    throw error;
  }
}
