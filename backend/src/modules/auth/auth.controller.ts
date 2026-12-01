import type { RequestHandler } from "express";

export const getCurrentOrganizationContext: RequestHandler = (
  _request,
  response,
) => {
  const organization = response.locals.organization;

  if (!organization) {
    response.status(403).json({
      success: false,
      error: {
        code: "ORGANIZATION_REQUIRED",
        message: "An active organization membership is required.",
      },
    });
    return;
  }

  response.status(200).json({ success: true, data: organization });
};
