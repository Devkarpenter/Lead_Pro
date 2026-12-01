import { logger } from "../common/logger.js";

export interface WorkerResource {
  name: string;
  close: () => Promise<unknown>;
}

export async function closeWorkerResources(resources: WorkerResource[]) {
  for (const resource of resources) {
    try {
      await resource.close();
    } catch (error) {
      logger.error(
        { err: error, resource: resource.name },
        "Failed to close worker dependency",
      );
      process.exitCode = 1;
    }
  }
}

export function registerWorkerShutdown(
  workerName: string,
  resources: WorkerResource[],
) {
  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal, worker: workerName }, "Shutting down worker");
    await closeWorkerResources(resources);
  };
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}
