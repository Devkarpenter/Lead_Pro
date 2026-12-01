import type { ErrorRequestHandler } from "express";

import { AppError } from "./app-error.js";
import { logger } from "../logger.js";

function getPrismaErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    /^P\d{4}$/.test(error.code)
  ) {
    return error.code;
  }

  return undefined;
}

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message },
    });
    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    response.status(413).json({
      success: false,
      error: {
        code: "REQUEST_TOO_LARGE",
        message: "The request body exceeds the allowed size.",
      },
    });
    return;
  }

  const prismaErrorCode = getPrismaErrorCode(error);
  if (prismaErrorCode === "P2002") {
    response.status(409).json({
      success: false,
      error: {
        code: "DUPLICATE_RECORD",
        message: "A record with the provided unique value already exists.",
      },
    });
    return;
  }

  if (prismaErrorCode === "P2025") {
    response.status(404).json({
      success: false,
      error: { code: "RECORD_NOT_FOUND", message: "The requested record was not found." },
    });
    return;
  }

  if (prismaErrorCode === "P2003") {
    response.status(409).json({
      success: false,
      error: {
        code: "INVALID_RELATIONSHIP",
        message: "A related record is not available in this organization.",
      },
    });
    return;
  }

  logger.error(
    { err: error, method: request.method, path: request.path },
    "Unhandled API request error",
  );
  response.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred.",
    },
  });
};
