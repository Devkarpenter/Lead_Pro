import type { RequestHandler } from "express";

import {
  getCurrentOrganization,
  listCurrentOrganizationMembers,
  listOrganizationsForUser,
} from "./organizations.service.js";
import { listOrganizationMembersQuerySchema } from "./organizations.schema.js";

export const listMyOrganizationsController: RequestHandler = async (
  _request,
  response,
) => {
  const clerkUserId = response.locals.clerkUserId;

  if (!clerkUserId) {
    response.status(401).json({
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Authentication is required." },
    });
    return;
  }

  const organizations = await listOrganizationsForUser(clerkUserId);
  response.status(200).json({ success: true, data: organizations });
};

export const getCurrentOrganizationController: RequestHandler = async (
  _request,
  response,
) => {
  const context = response.locals.organization;

  if (!context) {
    response.status(403).json({
      success: false,
      error: {
        code: "ORGANIZATION_REQUIRED",
        message: "An active organization membership is required.",
      },
    });
    return;
  }

  const organization = await getCurrentOrganization(context);

  if (!organization) {
    response.status(404).json({
      success: false,
      error: {
        code: "ORGANIZATION_NOT_FOUND",
        message: "The active organization is no longer available.",
      },
    });
    return;
  }

  response.status(200).json({
    success: true,
    data: { ...organization, role: context.role },
  });
};

export const listCurrentOrganizationMembersController: RequestHandler = async (
  request,
  response,
) => {
  const context = response.locals.organization;

  if (!context) {
    response.status(403).json({
      success: false,
      error: {
        code: "ORGANIZATION_REQUIRED",
        message: "An active organization membership is required.",
      },
    });
    return;
  }

  const query = listOrganizationMembersQuerySchema.safeParse(request.query);

  if (!query.success) {
    response.status(400).json({
      success: false,
      error: {
        code: "INVALID_QUERY",
        message: "The member-list pagination parameters are invalid.",
        details: query.error.issues.map(({ path, message }) => ({
          path: path.join("."),
          message,
        })),
      },
    });
    return;
  }

  const data = await listCurrentOrganizationMembers(context, query.data);
  response.status(200).json({ success: true, data });
};
