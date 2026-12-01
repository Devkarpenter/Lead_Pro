import { prisma } from "../../infrastructure/database/prisma.js";
import type { ListOrganizationMembersQuery } from "./organizations.schema.js";

export function findActiveOrganizationsForUser(clerkUserId: string) {
  return prisma.organizationMember.findMany({
    where: {
      isActive: true,
      user: {
        is: { clerkUserId, isActive: true, deletedAt: null },
      },
      organization: {
        is: { deletedAt: null },
      },
    },
    select: {
      role: true,
      joinedAt: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          createdAt: true,
        },
      },
    },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
  });
}

export function findActiveOrganizationById(organizationId: string) {
  return prisma.organization.findFirst({
    where: { id: organizationId, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export function findActiveOrganizationMembers(
  organizationId: string,
  { cursor, limit }: ListOrganizationMembersQuery,
) {
  return prisma.organizationMember.findMany({
    where: {
      organizationId,
      isActive: true,
      organization: {
        is: { deletedAt: null },
      },
      user: {
        is: { isActive: true, deletedAt: null },
      },
    },
    select: {
      id: true,
      role: true,
      joinedAt: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor
      ? {
          cursor: {
            id_organizationId: { id: cursor, organizationId },
          },
          skip: 1,
        }
      : {}),
  });
}
