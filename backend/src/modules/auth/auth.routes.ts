import { Router } from "express";

import { getCurrentOrganizationContext } from "./auth.controller.js";
import {
  requireAuth,
  requireOrganization,
} from "./auth.middleware.js";

export const authRouter = Router();

authRouter.get(
  "/me",
  requireAuth,
  requireOrganization,
  getCurrentOrganizationContext,
);
