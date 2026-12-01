import type { RequestHandler } from "express";

import { AppError } from "../../common/errors/app-error.js";
import { searchLeads } from "./search.service.js";
import { leadSearchQuerySchema } from "./search.schema.js";

export const searchLeadsController: RequestHandler = async (
  request,
  response,
) => {
  const context = response.locals.organization;
  if (!context) {
    throw new AppError(
      403,
      "ORGANIZATION_REQUIRED",
      "An active organization membership is required.",
    );
  }

  const query = leadSearchQuerySchema.safeParse(request.query);
  if (!query.success) {
    throw new AppError(400, "INVALID_SEARCH_QUERY", "Lead search parameters are invalid.");
  }

  const data = await searchLeads(context.organizationId, query.data);
  response.status(200).json({ success: true, data });
};

