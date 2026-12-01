import { z } from "zod";

export const listOrganizationMembersQuerySchema = z.object({
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export type ListOrganizationMembersQuery = z.infer<
  typeof listOrganizationMembersQuerySchema
>;
