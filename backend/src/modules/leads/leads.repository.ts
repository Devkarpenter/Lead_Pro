import { randomUUID } from "node:crypto";

import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../common/errors/app-error.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import type { OrganizationContext } from "../auth/auth.types.js";
import type {
  LeadCreateInput,
  LeadExportQuery,
  LeadListQuery,
  LeadUpdateInput,
} from "./leads.schema.js";

const leadSelection = {
  id: true,
  campaignId: true,
  assignedToUserId: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  company: true,
  designation: true,
  city: true,
  state: true,
  country: true,
  source: true,
  status: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
  assignedTo: {
    select: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  },
} satisfies Prisma.LeadSelect;

function leadWhere(organizationId: string, query: LeadListQuery | LeadExportQuery) {
  return {
    organizationId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.source ? { source: query.source } : {}),
    ...(query.city ? { city: query.city } : {}),
    ...(query.assignedTo ? { assignedToUserId: query.assignedTo } : {}),
    ...(query.q
      ? {
          OR: [
            { firstName: { contains: query.q, mode: "insensitive" as const } },
            { lastName: { contains: query.q, mode: "insensitive" as const } },
            { email: { contains: query.q, mode: "insensitive" as const } },
            { phone: { contains: query.q, mode: "insensitive" as const } },
            { company: { contains: query.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  } satisfies Prisma.LeadWhereInput;
}

function orderBy(sortBy: LeadListQuery["sortBy"], sortOrder: LeadListQuery["sortOrder"]) {
  return [{ [sortBy]: sortOrder }, { id: sortOrder }] as Prisma.LeadOrderByWithRelationInput[];
}

async function ensureCampaignBelongsToOrganization(
  transaction: Prisma.TransactionClient,
  organizationId: string,
  campaignId: string | null | undefined,
) {
  if (!campaignId) return;

  const campaign = await transaction.campaign.findFirst({
    where: { id: campaignId, organizationId },
    select: { id: true },
  });
  if (!campaign) {
    throw new AppError(
      400,
      "INVALID_CAMPAIGN",
      "The selected campaign is not available in this organization.",
    );
  }
}

async function writeLeadSideEffects(
  transaction: Prisma.TransactionClient,
  context: OrganizationContext,
  leadId: string,
  action: string,
  changes: Prisma.InputJsonValue,
  assignedToUserId?: string,
) {
  const operations: Promise<unknown>[] = [
    transaction.activity.create({
      data: {
        organizationId: context.organizationId,
        leadId,
        actorUserId: context.userId,
        type: action === "lead.assigned" ? "ASSIGNMENT" : "SYSTEM",
        description: action,
      },
    }),
    transaction.auditLog.create({
      data: {
        organizationId: context.organizationId,
        actorUserId: context.userId,
        action,
        entityType: "lead",
        entityId: leadId,
        changes,
      },
    }),
    transaction.outboxEvent.create({
      data: {
        organizationId: context.organizationId,
        aggregateType: "lead",
        aggregateId: leadId,
        eventType: action === "lead.deleted" ? "lead.deleted" : "lead.upserted",
        payload: { leadId },
      },
    }),
    transaction.outboxEvent.create({
      data: {
        organizationId: context.organizationId,
        aggregateType: "organization",
        aggregateId: context.organizationId,
        eventType: "analytics.organization_refresh",
        payload: {},
      },
    }),
  ];
  if (action === "lead.assigned") {
    if (!assignedToUserId) {
      throw new Error("Assigned lead events require an assignee.");
    }
    operations.push(
      transaction.outboxEvent.create({
        data: {
          organizationId: context.organizationId,
          aggregateType: "lead",
          aggregateId: leadId,
          eventType: "notification.lead_assigned",
          payload: {
            leadId,
            recipientUserId: assignedToUserId,
          },
        },
      }),
    );
  }
  await Promise.all(operations);
}

export function findLeads(
  organizationId: string,
  query: LeadListQuery,
) {
  const cursor = query.cursor;
  return prisma.lead.findMany({
    where: leadWhere(organizationId, query),
    select: leadSelection,
    orderBy: orderBy(query.sortBy, query.sortOrder),
    take: query.limit + 1,
    ...(cursor
      ? {
          cursor: {
            id_organizationId: {
              id: cursor,
              organizationId,
            },
          },
          skip: 1,
        }
      : {}),
  });
}

export function findLeadById(organizationId: string, id: string) {
  return prisma.lead.findFirst({
    where: { id, organizationId },
    select: leadSelection,
  });
}

export async function createLead(
  context: OrganizationContext,
  input: LeadCreateInput,
) {
  return prisma.$transaction(async (transaction) => {
    await ensureCampaignBelongsToOrganization(
      transaction,
      context.organizationId,
      input.campaignId,
    );
    const lead = await transaction.lead.create({
      data: {
        ...input,
        organizationId: context.organizationId,
      },
      select: leadSelection,
    });
    await writeLeadSideEffects(transaction, context, lead.id, "lead.created", {
      created: true,
    });
    return lead;
  });
}

export async function updateLead(
  context: OrganizationContext,
  id: string,
  input: LeadUpdateInput,
) {
  return prisma.$transaction(async (transaction) => {
    await ensureCampaignBelongsToOrganization(
      transaction,
      context.organizationId,
      input.campaignId,
    );
    const lead = await transaction.lead.update({
      where: {
        id_organizationId: { id, organizationId: context.organizationId },
      },
      data: input,
      select: leadSelection,
    });
    await writeLeadSideEffects(
      transaction,
      context,
      lead.id,
      "lead.updated",
      { fields: Object.keys(input) },
    );
    return lead;
  });
}

export async function deleteLead(
  context: OrganizationContext,
  id: string,
) {
  return prisma.$transaction(async (transaction) => {
    const lead = await transaction.lead.delete({
      where: {
        id_organizationId: { id, organizationId: context.organizationId },
      },
      select: { id: true },
    });
    await Promise.all([
      transaction.auditLog.create({
        data: {
          organizationId: context.organizationId,
          actorUserId: context.userId,
          action: "lead.deleted",
          entityType: "lead",
          entityId: lead.id,
          changes: { deleted: true },
        },
      }),
      transaction.outboxEvent.create({
        data: {
          organizationId: context.organizationId,
          aggregateType: "lead",
          aggregateId: lead.id,
          eventType: "lead.deleted",
          payload: { leadId: lead.id },
        },
      }),
      transaction.outboxEvent.create({
        data: {
          organizationId: context.organizationId,
          aggregateType: "organization",
          aggregateId: context.organizationId,
          eventType: "analytics.organization_refresh",
          payload: {},
        },
      }),
    ]);
  });
}

export async function assignLead(
  context: OrganizationContext,
  id: string,
  assignedToUserId: string,
) {
  return prisma.$transaction(async (transaction) => {
    const assignee = await transaction.organizationMember.findFirst({
      where: {
        organizationId: context.organizationId,
        userId: assignedToUserId,
        isActive: true,
        user: { is: { isActive: true, deletedAt: null } },
      },
      select: { userId: true },
    });
    if (!assignee) {
      throw new AppError(
        400,
        "INVALID_ASSIGNEE",
        "The selected assignee is not an active member of this organization.",
      );
    }

    const lead = await transaction.lead.update({
      where: {
        id_organizationId: { id, organizationId: context.organizationId },
      },
      data: { assignedToUserId },
      select: leadSelection,
    });
    await transaction.leadAssignment.updateMany({
      where: {
        organizationId: context.organizationId,
        leadId: id,
        unassignedAt: null,
      },
      data: { unassignedAt: new Date() },
    });
    await transaction.leadAssignment.create({
      data: {
        organizationId: context.organizationId,
        leadId: id,
        assignedToUserId,
        assignedByUserId: context.userId,
      },
    });
    await writeLeadSideEffects(
      transaction,
      context,
      lead.id,
      "lead.assigned",
      { assignedToUserId },
      assignedToUserId,
    );
    return lead;
  });
}

export async function importLeads(
  organizationId: string,
  userId: string,
  importBatchId: string,
  inputs: LeadCreateInput[],
) {
  return prisma.$transaction(async (transaction) => {
    const previousImport = await transaction.outboxEvent.findUnique({
      where: { id: importBatchId },
      select: { organizationId: true, eventType: true, payload: true },
    });
    if (previousImport) {
      const payload = previousImport.payload;
      const importedCount =
        typeof payload === "object" &&
        payload !== null &&
        !Array.isArray(payload) &&
        "importedCount" in payload &&
        typeof payload.importedCount === "number"
          ? payload.importedCount
          : undefined;
      if (
        previousImport.organizationId !== organizationId ||
        previousImport.eventType !== "lead.import.completed" ||
        importedCount === undefined
      ) {
        throw new AppError(
          409,
          "IMPORT_IDEMPOTENCY_CONFLICT",
          "The import job ID has already been used for a different operation.",
        );
      }
      return { importedCount };
    }

    const campaignIds = [
      ...new Set(
        inputs.flatMap((input) => (input.campaignId ? [input.campaignId] : [])),
      ),
    ];
    if (campaignIds.length > 0) {
      const campaigns = await transaction.campaign.findMany({
        where: {
          organizationId,
          id: { in: campaignIds },
        },
        select: { id: true },
      });
      if (campaigns.length !== campaignIds.length) {
        throw new AppError(
          400,
          "INVALID_CAMPAIGN",
          "One or more selected campaigns are not available in this organization.",
        );
      }
    }

    const leads = inputs.map((input) => ({
      ...input,
      id: randomUUID(),
      organizationId,
    }));
    await transaction.lead.createMany({ data: leads });
    await transaction.activity.createMany({
      data: leads.map((lead) => ({
        organizationId,
        leadId: lead.id,
        actorUserId: userId,
        type: "SYSTEM",
        description: "lead.imported",
      })),
    });
    await transaction.auditLog.createMany({
      data: leads.map((lead) => ({
        organizationId,
        actorUserId: userId,
        action: "lead.imported",
        entityType: "lead",
        entityId: lead.id,
        changes: { created: true, import: true },
      })),
    });
    await Promise.all([
      transaction.outboxEvent.createMany({
        data: leads.map((lead) => ({
          organizationId,
          aggregateType: "lead",
          aggregateId: lead.id,
          eventType: "lead.upserted",
          payload: { leadId: lead.id },
        })),
      }),
      transaction.outboxEvent.create({
        data: {
          organizationId,
          aggregateType: "organization",
          aggregateId: organizationId,
          eventType: "analytics.organization_refresh",
          payload: {},
        },
      }),
      transaction.outboxEvent.create({
        data: {
          id: importBatchId,
          organizationId,
          aggregateType: "lead_import",
          aggregateId: importBatchId,
          eventType: "lead.import.completed",
          payload: { importedCount: leads.length },
        },
      }),
    ]);
    return { importedCount: leads.length };
  });
}
