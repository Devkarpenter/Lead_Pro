import { clerkMiddleware } from "@clerk/express";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";

import { env, requireClerkEnvironment } from "./config/env.js";
import { logger } from "./common/logger.js";
import { errorHandler } from "./common/errors/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { clerkWebhookRouter } from "./modules/auth/clerk-webhook.routes.js";
import { organizationsRouter } from "./modules/organizations/organizations.routes.js";
import { leadsRouter } from "./modules/leads/leads.routes.js";
import { searchRouter } from "./modules/search/search.routes.js";

export const app = express();
const clerkEnvironment = requireClerkEnvironment();

app.disable("x-powered-by");
app.use(
  clerkMiddleware({
    publishableKey: clerkEnvironment.CLERK_PUBLISHABLE_KEY,
    secretKey: clerkEnvironment.CLERK_SECRET_KEY,
    authorizedParties: [env.CORS_ORIGIN],
  }),
);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(pinoHttp({ logger }));

app.use("/api/webhooks", clerkWebhookRouter);
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", authRouter);
app.use("/api/organizations", organizationsRouter);
app.use("/api/leads", leadsRouter);
app.use("/api/search", searchRouter);

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    success: true,
    data: { status: "ok" },
  });
});

app.use(errorHandler);
