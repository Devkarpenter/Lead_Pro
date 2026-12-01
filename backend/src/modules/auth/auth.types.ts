import type { OrganizationRole } from "../../generated/prisma/enums.js";

export interface OrganizationContext {
  userId: string;
  organizationId: string;
  clerkUserId: string;
  clerkOrganizationId: string;
  role: OrganizationRole;
}
