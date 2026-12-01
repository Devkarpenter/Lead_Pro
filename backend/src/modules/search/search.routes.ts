import { Router } from "express";

import {
  requireAuth,
  requireOrganization,
} from "../auth/auth.middleware.js";
import { searchLeadsController } from "./search.controller.js";

export const searchRouter = Router();

searchRouter.get(
  "/leads",
  requireAuth,
  requireOrganization,
  searchLeadsController,
);

