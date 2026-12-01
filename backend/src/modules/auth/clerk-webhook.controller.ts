import { verifyWebhook } from "@clerk/express/webhooks";
import type { RequestHandler } from "express";

import { requireClerkEnvironment } from "../../config/env.js";
import { logger } from "../../common/logger.js";
import { processClerkWebhook } from "./clerk-webhook.service.js";

const { CLERK_WEBHOOK_SIGNING_SECRET } = requireClerkEnvironment();

export const clerkWebhookController: RequestHandler = async (
  request,
  response,
) => {
  if (!Buffer.isBuffer(request.body)) {
    response.status(400).json({
      success: false,
      error: {
        code: "INVALID_WEBHOOK_BODY",
        message: "Expected a raw JSON webhook body.",
      },
    });
    return;
  }

  let event: unknown;
  try {
    event = await verifyWebhook(request, {
      signingSecret: CLERK_WEBHOOK_SIGNING_SECRET,
    });
  } catch (error) {
    logger.warn({ err: error }, "Rejected Clerk webhook signature");
    response.status(400).json({
      success: false,
      error: {
        code: "INVALID_WEBHOOK_SIGNATURE",
        message: "Webhook signature verification failed.",
      },
    });
    return;
  }

  try {
    const processed = await processClerkWebhook(event);
    response.status(200).json({
      success: true,
      data: { processed },
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to process Clerk webhook");
    response.status(500).json({
      success: false,
      error: {
        code: "WEBHOOK_PROCESSING_FAILED",
        message: "The verified webhook could not be processed.",
      },
    });
  }
};
