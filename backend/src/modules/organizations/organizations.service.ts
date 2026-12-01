import type { OrganizationContext } from "../auth/auth.types.js";
import {
  findActiveOrganizationById,
  findActiveOrganizationMembers,
  findActiveOrganizationsForUser,
} from "./organizations.repository.js";
import type { ListOrganizationMembersQuery } from "./organizations.schema.js";

export async function listOrganizationsForUser(clerkUserId: string) {
  const memberships = await findActiveOrganizationsForUser(clerkUserId);

  return memberships.map(({ organization, role, joinedAt }) => ({
    ...organization,
    role,
    joinedAt,
  }));
}

export function getCurrentOrganization(context: OrganizationContext) {
  return findActiveOrganizationById(context.organizationId);
}

export async function listCurrentOrganizationMembers(
  context: OrganizationContext,
  query: ListOrganizationMembersQuery,
) {
  const rows = await findActiveOrganizationMembers(
    context.organizationId,
    query,
  );
  const hasMore = rows.length > query.limit;
  const members = rows.slice(0, query.limit);

  return {
    members,
    nextCursor: hasMore ? (members.at(-1)?.id ?? null) : null,
  };
}
