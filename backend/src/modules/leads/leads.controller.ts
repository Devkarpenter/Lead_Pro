import type { RequestHandler } from "express";

import { AppError } from "../../common/errors/app-error.js";
import {
  assignLead,
  createLead,
  deleteLead,
  enqueueLeadImport,
  exportLeads,
  getLeadImportStatus,
  getLead,
  listLeads,
  updateLead,
} from "./leads.service.js";
import {
  assignLeadSchema,
  leadCreateSchema,
  leadExportQuerySchema,
  leadImportJobParamsSchema,
  leadIdParamsSchema,
  leadListQuerySchema,
  leadUpdateSchema,
} from "./leads.schema.js";

function organizationContext(response: Parameters<RequestHandler>[1]) {
  const context = response.locals.organization;
  if (!context) {
    throw new AppError(
      403,
      "ORGANIZATION_REQUIRED",
      "An active organization membership is required.",
    );
  }
  return context;
}

export const listLeadsController: RequestHandler = async (request, response) => {
  const query = leadListQuerySchema.safeParse(request.query);
  if (!query.success) {
    throw new AppError(400, "INVALID_QUERY", "Lead-list query parameters are invalid.");
  }
  const data = await listLeads(organizationContext(response), query.data);
  response.status(200).json({ success: true, data });
};

export const getLeadController: RequestHandler = async (request, response) => {
  const params = leadIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    throw new AppError(400, "INVALID_LEAD_ID", "The lead ID is invalid.");
  }
  const lead = await getLead(organizationContext(response), params.data.id);
  response.status(200).json({ success: true, data: lead });
};

export const createLeadController: RequestHandler = async (request, response) => {
  const input = leadCreateSchema.safeParse(request.body);
  if (!input.success) {
    throw new AppError(400, "INVALID_LEAD", "Lead details are invalid.");
  }
  const lead = await createLead(organizationContext(response), input.data);
  response.status(201).json({ success: true, data: lead });
};

export const updateLeadController: RequestHandler = async (request, response) => {
  const params = leadIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    throw new AppError(400, "INVALID_LEAD_ID", "The lead ID is invalid.");
  }
  const input = leadUpdateSchema.safeParse(request.body);
  if (!input.success) {
    throw new AppError(400, "INVALID_LEAD", "Lead updates are invalid.");
  }
  const lead = await updateLead(
    organizationContext(response),
    params.data.id,
    input.data,
  );
  response.status(200).json({ success: true, data: lead });
};

export const deleteLeadController: RequestHandler = async (request, response) => {
  const params = leadIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    throw new AppError(400, "INVALID_LEAD_ID", "The lead ID is invalid.");
  }
  await deleteLead(organizationContext(response), params.data.id);
  response.status(204).end();
};

export const assignLeadController: RequestHandler = async (request, response) => {
  const params = leadIdParamsSchema.safeParse(request.params);
  const input = assignLeadSchema.safeParse(request.body);
  if (!params.success) {
    throw new AppError(400, "INVALID_LEAD_ID", "The lead ID is invalid.");
  }
  if (!input.success) {
    throw new AppError(400, "INVALID_ASSIGNMENT", "Assignment details are invalid.");
  }
  const lead = await assignLead(
    organizationContext(response),
    params.data.id,
    input.data.assignedToUserId,
  );
  response.status(200).json({ success: true, data: lead });
};

export const importLeadsController: RequestHandler = async (request, response) => {
  if (typeof request.body !== "string") {
    throw new AppError(400, "INVALID_CSV", "Provide the import as a text/csv request body.");
  }
  const data = await enqueueLeadImport(
    organizationContext(response),
    request.body,
  );
  response.status(202).json({ success: true, data });
};

export const getLeadImportStatusController: RequestHandler = async (
  request,
  response,
) => {
  const params = leadImportJobParamsSchema.safeParse(request.params);
  if (!params.success) {
    throw new AppError(400, "INVALID_IMPORT_JOB_ID", "The import job ID is invalid.");
  }
  const data = await getLeadImportStatus(
    organizationContext(response).organizationId,
    params.data.jobId,
  );
  response.status(200).json({ success: true, data });
};

export const exportLeadsController: RequestHandler = async (request, response) => {
  const query = leadExportQuerySchema.safeParse(request.query);
  if (!query.success) {
    throw new AppError(400, "INVALID_QUERY", "Lead-export query parameters are invalid.");
  }
  const csv = await exportLeads(organizationContext(response), query.data);
  response
    .status(200)
    .type("text/csv")
    .attachment("leads.csv")
    .send(csv);
};
