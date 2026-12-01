import { Router } from "express";

import { OrganizationRole } from "../../generated/prisma/enums.js";
import {
  requireAuth,
  requireOrganization,
  requireRole,
} from "../auth/auth.middleware.js";
import {
  getCurrentOrganizationController,
  listCurrentOrganizationMembersController,
  listMyOrganizationsController,
} from "./organizations.controller.js";

export const organizationsRouter = Router();

organizationsRouter.get(
  "/",
  requireAuth,
  listMyOrganizationsController,
);
organizationsRouter.get(
  "/current",
  requireAuth,
  requireOrganization,
  getCurrentOrganizationController,
);
organizationsRouter.get(
  "/current/members",
  requireAuth,
  requireOrganization,
  requireRole(
    OrganizationRole.ADMIN,
    OrganizationRole.MANAGER,
  ),
  listCurrentOrganizationMembersController,
);
