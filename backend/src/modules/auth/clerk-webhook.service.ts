import { OrganizationRole } from "../../generated/prisma/enums.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import {
  clerkMembershipWebhookDataSchema,
  clerkOrganizationWebhookDataSchema,
  clerkUserWebhookDataSchema,
  clerkWebhookEnvelopeSchema,
} from "./clerk-webhook.schema.js";

function mapClerkRole(role: string): OrganizationRole {
  switch (role) {
    case "org:admin":
      return OrganizationRole.ADMIN;
    case "org:manager":
      return OrganizationRole.MANAGER;
    case "org:team_lead":
      return OrganizationRole.TEAM_LEAD;
    case "org:agent":
    case "org:member":
    default:
      return OrganizationRole.AGENT;
  }
}

function slugFromName(name: string, clerkId: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${base || "organization"}-${clerkId.slice(-8).toLowerCase()}`;
}

function eventDate(updatedAt: number | undefined, timestamp: number): Date {
  return new Date(Math.max(updatedAt ?? timestamp, timestamp));
}

async function syncUser(
  data: ReturnType<typeof clerkUserWebhookDataSchema.parse>,
  timestamp: number,
  deleted: boolean,
): Promise<void> {
  const changedAt = eventDate(deleted ? undefined : data.updated_at, timestamp);
  const primaryEmail =
    data.email_addresses.find(
      (email) => email.id === data.primary_email_address_id,
    )?.email_address ??
    data.email_addresses[0]?.email_address ??
    null;

  await prisma.$transaction(
    async (transaction) => {
      const current = await transaction.user.findUnique({
        where: { clerkUserId: data.id },
        select: { clerkUpdatedAt: true, deletedAt: true },
      });

      if (
        current?.clerkUpdatedAt &&
        current.clerkUpdatedAt.getTime() >= changedAt.getTime()
      ) {
        return;
      }

      if (!deleted && current?.deletedAt) {
        return;
      }

      const user = await transaction.user.upsert({
        where: { clerkUserId: data.id },
        create: {
          clerkUserId: data.id,
          email: deleted ? null : primaryEmail,
          firstName: deleted ? null : (data.first_name ?? null),
          lastName: deleted ? null : (data.last_name ?? null),
          imageUrl: deleted ? null : (data.image_url ?? null),
          isActive: !deleted,
          clerkUpdatedAt: changedAt,
          deletedAt: deleted ? changedAt : null,
        },
        update: deleted
          ? {
              email: null,
              firstName: null,
              lastName: null,
              imageUrl: null,
              isActive: false,
              clerkUpdatedAt: changedAt,
              deletedAt: changedAt,
            }
          : {
              email: primaryEmail,
              firstName: data.first_name ?? null,
              lastName: data.last_name ?? null,
              imageUrl: data.image_url ?? null,
              isActive: true,
              clerkUpdatedAt: changedAt,
            },
        select: { id: true },
      });

      if (deleted) {
        await transaction.organizationMember.updateMany({
          where: { userId: user.id },
          data: { isActive: false, clerkUpdatedAt: changedAt },
        });
      }
    },
    { isolationLevel: "Serializable" },
  );
}

async function syncOrganization(
  data: ReturnType<typeof clerkOrganizationWebhookDataSchema.parse>,
  timestamp: number,
  deleted: boolean,
): Promise<void> {
  const changedAt = eventDate(deleted ? undefined : data.updated_at, timestamp);

  await prisma.$transaction(
    async (transaction) => {
      const current = await transaction.organization.findUnique({
        where: { clerkOrganizationId: data.id },
        select: { id: true, name: true, slug: true, clerkUpdatedAt: true, deletedAt: true },
      });

      if (
        current?.clerkUpdatedAt &&
        current.clerkUpdatedAt.getTime() >= changedAt.getTime()
      ) {
        return;
      }

      if (!deleted && current?.deletedAt) {
        return;
      }

      const name =
        data.name ?? current?.name ?? `Deleted organization ${data.id}`;
      const slug =
        data.slug?.trim() || current?.slug || slugFromName(name, data.id);

      if (deleted) {
        const organization = await transaction.organization.upsert({
          where: { clerkOrganizationId: data.id },
          create: {
            clerkOrganizationId: data.id,
            name,
            slug,
            clerkUpdatedAt: changedAt,
            deletedAt: changedAt,
          },
          update: { clerkUpdatedAt: changedAt, deletedAt: changedAt },
          select: { id: true },
        });

        await transaction.organizationMember.updateMany({
          where: { organizationId: organization.id },
          data: { isActive: false, clerkUpdatedAt: changedAt },
        });
        return;
      }

      if (!data.name) {
        throw new Error("Clerk organization event is missing its name.");
      }

      await transaction.organization.upsert({
        where: { clerkOrganizationId: data.id },
        create: {
          clerkOrganizationId: data.id,
          name: data.name,
          slug,
          clerkUpdatedAt: changedAt,
        },
        update: {
          name: data.name,
          slug,
          clerkUpdatedAt: changedAt,
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
}

async function syncMembership(
  data: ReturnType<typeof clerkMembershipWebhookDataSchema.parse>,
  timestamp: number,
  deleted: boolean,
): Promise<void> {
  const changedAt = eventDate(deleted ? undefined : data.updated_at, timestamp);

  await prisma.$transaction(
    async (transaction) => {
      const organization = await transaction.organization.findUnique({
        where: { clerkOrganizationId: data.organization.id },
        select: { id: true, deletedAt: true },
      });
      const user = await transaction.user.findUnique({
        where: { clerkUserId: data.public_user_data.user_id },
        select: { id: true, isActive: true, deletedAt: true },
      });

      if (!organization || !user) {
        throw new Error(
          "Clerk membership arrived before its organization or user was synchronized.",
        );
      }

      if (organization.deletedAt || user.deletedAt || !user.isActive) {
        return;
      }

      const existing = await transaction.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: organization.id,
            userId: user.id,
          },
        },
        select: { clerkMembershipId: true, clerkUpdatedAt: true },
      });

      if (
        existing?.clerkUpdatedAt &&
        existing.clerkUpdatedAt.getTime() >= changedAt.getTime()
      ) {
        return;
      }

      const membershipWithClerkId =
        await transaction.organizationMember.findUnique({
          where: { clerkMembershipId: data.id },
          select: { organizationId: true, userId: true },
        });

      if (
        membershipWithClerkId &&
        (membershipWithClerkId.organizationId !== organization.id ||
          membershipWithClerkId.userId !== user.id)
      ) {
        throw new Error("Clerk membership ID is already linked to another member.");
      }

      await transaction.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId: organization.id,
            userId: user.id,
          },
        },
        create: {
          organizationId: organization.id,
          userId: user.id,
          clerkMembershipId: data.id,
          role: deleted ? OrganizationRole.AGENT : mapClerkRole(data.role),
          isActive: !deleted,
          clerkUpdatedAt: changedAt,
        },
        update: {
          clerkMembershipId: data.id,
          role: deleted ? OrganizationRole.AGENT : mapClerkRole(data.role),
          isActive: !deleted,
          clerkUpdatedAt: changedAt,
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
}

export async function processClerkWebhook(payload: unknown): Promise<boolean> {
  const event = clerkWebhookEnvelopeSchema.parse(payload);

  switch (event.type) {
    case "user.created":
    case "user.updated":
      await syncUser(
        clerkUserWebhookDataSchema.parse(event.data),
        event.timestamp,
        false,
      );
      return true;
    case "user.deleted":
      await syncUser(
        clerkUserWebhookDataSchema.parse(event.data),
        event.timestamp,
        true,
      );
      return true;
    case "organization.created":
    case "organization.updated":
      await syncOrganization(
        clerkOrganizationWebhookDataSchema.parse(event.data),
        event.timestamp,
        false,
      );
      return true;
    case "organization.deleted":
      await syncOrganization(
        clerkOrganizationWebhookDataSchema.parse(event.data),
        event.timestamp,
        true,
      );
      return true;
    case "organizationMembership.created":
    case "organizationMembership.updated":
      await syncMembership(
        clerkMembershipWebhookDataSchema.parse(event.data),
        event.timestamp,
        false,
      );
      return true;
    case "organizationMembership.deleted":
      await syncMembership(
        clerkMembershipWebhookDataSchema.parse(event.data),
        event.timestamp,
        true,
      );
      return true;
    default:
      return false;
  }
}
