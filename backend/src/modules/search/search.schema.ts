import { z } from "zod";

import { leadPrioritySchema, leadStatusSchema } from "../leads/leads.schema.js";

export const leadSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  mode: z.enum(["fuzzy", "autocomplete", "standard", "exact"]).default("fuzzy"),
  status: leadStatusSchema.optional(),
  priority: leadPrioritySchema.optional(),
  source: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  assignedTo: z.uuid().optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "firstName", "lastName", "company", "status", "priority"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export type LeadSearchQuery = z.infer<typeof leadSearchQuerySchema>;

