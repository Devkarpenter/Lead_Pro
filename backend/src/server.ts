import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./common/logger.js";
import { prisma } from "./infrastructure/database/prisma.js";
import { elasticsearch } from "./infrastructure/elasticsearch/client.js";
import { allQueues } from "./infrastructure/queues/queues.js";
import { redis } from "./infrastructure/redis/client.js";

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "LeadSphere API listening");
});

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down LeadSphere API");
  server.close(async (serverError) => {
    const queueResults = await Promise.allSettled(
      allQueues.map((queue) => queue.close()),
    );
    const dependencyResults = await Promise.allSettled([
      prisma.$disconnect(),
      elasticsearch.close(),
      redis.quit(),
    ]);
    for (const result of [...queueResults, ...dependencyResults]) {
      if (result.status === "rejected") {
        logger.error({ err: result.reason }, "Failed to close an API dependency");
        process.exitCode = 1;
      }
    }
    if (serverError) {
      logger.error({ err: serverError }, "Failed to close HTTP server cleanly");
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
