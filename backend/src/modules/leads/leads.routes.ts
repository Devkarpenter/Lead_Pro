import { Router, text } from "express";

import { OrganizationRole } from "../../generated/prisma/enums.js";
import {
  requireAuth,
  requireOrganization,
  requireRole,
} from "../auth/auth.middleware.js";
import {
  assignLeadController,
  createLeadController,
  deleteLeadController,
  exportLeadsController,
  getLeadController,
  getLeadImportStatusController,
  importLeadsController,
  listLeadsController,
  updateLeadController,
} from "./leads.controller.js";

export const leadsRouter = Router();

leadsRouter.use(requireAuth, requireOrganization);
leadsRouter.post("/", createLeadController);
leadsRouter.get("/", listLeadsController);
leadsRouter.post(
  "/import",
  requireRole(OrganizationRole.ADMIN, OrganizationRole.MANAGER),
  text({ type: ["text/csv", "application/csv"], limit: "5mb" }),
  importLeadsController,
);
leadsRouter.get(
  "/import/:jobId",
  requireRole(OrganizationRole.ADMIN, OrganizationRole.MANAGER),
  getLeadImportStatusController,
);
leadsRouter.get(
  "/export",
  requireRole(OrganizationRole.ADMIN, OrganizationRole.MANAGER),
  exportLeadsController,
);
leadsRouter.post(
  "/:id/assign",
  requireRole(OrganizationRole.ADMIN, OrganizationRole.MANAGER),
  assignLeadController,
);
leadsRouter.get("/:id", getLeadController);
leadsRouter.patch("/:id", updateLeadController);
leadsRouter.delete("/:id", deleteLeadController);
