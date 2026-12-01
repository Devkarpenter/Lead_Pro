import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

import { OrganizationRole } from "../../generated/prisma/enums.js";
import { prisma } from "../../infrastructure/database/prisma.js";

export const requireAuth: RequestHandler = (request, response, next) => {
  const { isAuthenticated, userId } = getAuth(request);

  if (!isAuthenticated || !userId) {
    response.status(401).json({
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Authentication is required." },
    });
    return;
  }

  response.locals.clerkUserId = userId;
  next();
};

export const requireOrganization: RequestHandler = async (
  request,
  response,
  next,
) => {
  const { isAuthenticated, userId, orgId } = getAuth(request);

  if (!isAuthenticated || !userId) {
    response.status(401).json({
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Authentication is required." },
    });
    return;
  }

  if (!orgId) {
    response.status(403).json({
      success: false,
      error: {
        code: "ORGANIZATION_REQUIRED",
        message: "Select an active organization to continue.",
      },
    });
    return;
  }

  const membership = await prisma.organizationMember.findFirst({
    where: {
      isActive: true,
      organization: {
        is: { clerkOrganizationId: orgId, deletedAt: null },
      },
      user: {
        is: { clerkUserId: userId, isActive: true, deletedAt: null },
      },
    },
    select: {
      userId: true,
      organizationId: true,
      role: true,
      organization: { select: { clerkOrganizationId: true } },
    },
  });

  if (!membership?.organization.clerkOrganizationId) {
    response.status(403).json({
      success: false,
      error: {
        code: "ORGANIZATION_ACCESS_DENIED",
        message: "You are not an active member of this organization.",
      },
    });
    return;
  }

  response.locals.organization = {
    userId: membership.userId,
    organizationId: membership.organizationId,
    clerkUserId: userId,
    clerkOrganizationId: membership.organization.clerkOrganizationId,
    role: membership.role,
  };
  next();
};

export function requireRole(...roles: OrganizationRole[]): RequestHandler {
  return (_request, response, next) => {
    const organization = response.locals.organization;

    if (!organization || !roles.includes(organization.role)) {
      response.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "You do not have permission." },
      });
      return;
    }

    next();
  };
}
