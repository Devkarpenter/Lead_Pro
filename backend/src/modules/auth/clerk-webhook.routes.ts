import express, { Router } from "express";

import { clerkWebhookController } from "./clerk-webhook.controller.js";

export const clerkWebhookRouter = Router();

clerkWebhookRouter.post(
  "/clerk",
  express.raw({ type: "application/json", limit: "1mb" }),
  clerkWebhookController,
);
