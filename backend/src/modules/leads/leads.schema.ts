import { z } from "zod";

const emptyAsUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(
    emptyAsUndefined,
    z.string().trim().max(max).nullable().optional(),
  );

const optionalEmail = z.preprocess(
  emptyAsUndefined,
  z.string().trim().email().max(320).nullable().optional(),
);

const optionalUuid = z.preprocess(
  emptyAsUndefined,
  z.uuid().nullable().optional(),
);

export const leadStatusSchema = z.enum([
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CONVERTED",
  "LOST",
]);

export const leadPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH"]);

export const leadCreateSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email: optionalEmail,
    phone: optionalText(50),
    company: optionalText(200),
    designation: optionalText(120),
    city: optionalText(120),
    state: optionalText(120),
    country: optionalText(120),
    source: optionalText(100),
    campaignId: optionalUuid,
    status: leadStatusSchema.optional(),
    priority: leadPrioritySchema.optional(),
  })
  .strict();

export const leadUpdateSchema = leadCreateSchema
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one lead field must be provided.",
  });

export const leadIdParamsSchema = z.object({
  id: z.uuid(),
});

export const leadImportJobParamsSchema = z.object({
  jobId: z.uuid(),
});

export const leadListQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  status: leadStatusSchema.optional(),
  priority: leadPrioritySchema.optional(),
  source: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  assignedTo: z.uuid().optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "firstName", "lastName", "company", "status", "priority"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const leadExportQuerySchema = leadListQuerySchema
  .omit({ cursor: true, limit: true })
  .extend({
    limit: z.coerce.number().int().min(1).max(10_000).default(10_000),
  });

export const assignLeadSchema = z
  .object({
    assignedToUserId: z.uuid(),
  })
  .strict();

export type LeadCreateInput = z.infer<typeof leadCreateSchema>;
export type LeadUpdateInput = z.infer<typeof leadUpdateSchema>;
export type LeadIdParams = z.infer<typeof leadIdParamsSchema>;
export type LeadImportJobParams = z.infer<typeof leadImportJobParamsSchema>;
export type LeadListQuery = z.infer<typeof leadListQuerySchema>;
export type LeadExportQuery = z.infer<typeof leadExportQuerySchema>;
export type AssignLeadInput = z.infer<typeof assignLeadSchema>;
