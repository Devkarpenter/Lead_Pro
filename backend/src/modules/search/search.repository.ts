import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../infrastructure/database/prisma.js";

const leadIndexSelection = {
  id: true,
  organizationId: true,
  campaignId: true,
  assignedToUserId: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  company: true,
  designation: true,
  city: true,
  state: true,
  country: true,
  source: true,
  status: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
  assignedTo: {
    select: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  },
} satisfies Prisma.LeadSelect;

export function findLeadForIndex(organizationId: string, leadId: string) {
  return prisma.lead.findFirst({
    where: { id: leadId, organizationId },
    select: leadIndexSelection,
  });
}

