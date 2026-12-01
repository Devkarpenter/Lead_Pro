import { randomUUID } from "node:crypto";

import { stringify } from "csv-stringify/sync";

import { AppError } from "../../common/errors/app-error.js";
import {
  bulkLeadImportQueue,
  type BulkLeadImportJob,
} from "../../infrastructure/queues/queues.js";
import type { OrganizationContext } from "../auth/auth.types.js";
import { leadCsvHeaders, parseLeadImportCsv } from "./lead-import-csv.js";
import {
  assignLead as assignLeadRecord,
  createLead as createLeadRecord,
  deleteLead as deleteLeadRecord,
  findLeadById,
  findLeads,
  importLeads as importLeadRecords,
  updateLead as updateLeadRecord,
} from "./leads.repository.js";
import {
  type LeadCreateInput,
  type LeadExportQuery,
  type LeadListQuery,
  type LeadUpdateInput,
} from "./leads.schema.js";

function safeCsvValue(value: string | null) {
  const firstNonWhitespace = value?.trimStart().charAt(0);
  return firstNonWhitespace && ["=", "+", "-", "@"].includes(firstNonWhitespace)
    ? `'${value}`
    : value;
}

export async function listLeads(
  context: OrganizationContext,
  query: LeadListQuery,
) {
  const rows = await findLeads(context.organizationId, query);
  const hasMore = rows.length > query.limit;
  const leads = rows.slice(0, query.limit);
  return {
    leads,
    nextCursor: hasMore ? (leads.at(-1)?.id ?? null) : null,
  };
}

export async function getLead(context: OrganizationContext, id: string) {
  const lead = await findLeadById(context.organizationId, id);
  if (!lead) {
    throw new AppError(404, "LEAD_NOT_FOUND", "The requested lead was not found.");
  }
  return lead;
}

export function createLead(context: OrganizationContext, input: LeadCreateInput) {
  return createLeadRecord(context, input);
}

export function updateLead(
  context: OrganizationContext,
  id: string,
  input: LeadUpdateInput,
) {
  return updateLeadRecord(context, id, input);
}

export function deleteLead(context: OrganizationContext, id: string) {
  return deleteLeadRecord(context, id);
}

export function assignLead(
  context: OrganizationContext,
  id: string,
  assignedToUserId: string,
) {
  return assignLeadRecord(context, id, assignedToUserId);
}

export async function enqueueLeadImport(
  context: OrganizationContext,
  csv: string,
) {
  const importBatchId = randomUUID();
  await bulkLeadImportQueue.add(
    "bulk-lead-import",
    {
      importBatchId,
      organizationId: context.organizationId,
      userId: context.userId,
      leads: parseLeadImportCsv(csv),
    },
    { jobId: importBatchId },
  );
  return { jobId: importBatchId, state: "queued" as const };
}

export function processLeadImportJob(job: BulkLeadImportJob) {
  return importLeadRecords(
    job.organizationId,
    job.userId,
    job.importBatchId,
    job.leads,
  );
}

export async function getLeadImportStatus(
  organizationId: string,
  jobId: string,
) {
  const job = await bulkLeadImportQueue.getJob(jobId);
  if (!job || job.data.organizationId !== organizationId) {
    throw new AppError(404, "IMPORT_JOB_NOT_FOUND", "The import job was not found.");
  }

  const state = await job.getState();
  const completedCount =
    typeof job.returnvalue === "object" &&
    job.returnvalue !== null &&
    "importedCount" in job.returnvalue &&
    typeof job.returnvalue.importedCount === "number"
      ? job.returnvalue.importedCount
      : undefined;
  return {
    jobId,
    state,
    ...(state === "completed" && completedCount !== undefined
      ? { importedCount: completedCount }
      : {}),
    ...(state === "failed" ? { error: "The import could not be completed." } : {}),
  };
}

export async function exportLeads(
  context: OrganizationContext,
  query: LeadExportQuery,
) {
  const leads = await findLeads(context.organizationId, {
    ...query,
    cursor: undefined,
    limit: query.limit,
  });
  if (leads.length > query.limit) {
    throw new AppError(
      400,
      "EXPORT_LIMIT_EXCEEDED",
      "The export exceeds the requested limit. Refine the filters or increase the limit.",
    );
  }
  return stringify(
    leads.map((lead) => ({
      firstName: safeCsvValue(lead.firstName),
      lastName: safeCsvValue(lead.lastName),
      email: safeCsvValue(lead.email),
      phone: safeCsvValue(lead.phone),
      company: safeCsvValue(lead.company),
      designation: safeCsvValue(lead.designation),
      city: safeCsvValue(lead.city),
      state: safeCsvValue(lead.state),
      country: safeCsvValue(lead.country),
      source: safeCsvValue(lead.source),
      status: lead.status,
      priority: lead.priority,
      campaignId: lead.campaignId,
    })),
    { header: true, columns: [...leadCsvHeaders] },
  );
}
