import { z } from "zod";

export const clerkWebhookEnvelopeSchema = z.object({
  type: z.string(),
  timestamp: z.number().finite(),
  data: z.unknown(),
});

export const clerkUserWebhookDataSchema = z.object({
  id: z.string().min(1),
  email_addresses: z
    .array(
      z.object({
        id: z.string().min(1),
        email_address: z.string().email(),
      }),
    )
    .default([]),
  primary_email_address_id: z.string().nullable().optional(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  updated_at: z.number().finite().optional(),
});

export const clerkOrganizationWebhookDataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).optional(),
  slug: z.string().nullable().optional(),
  updated_at: z.number().finite().optional(),
});

export const clerkMembershipWebhookDataSchema = z.object({
  id: z.string().min(1),
  role: z.string().min(1),
  organization: z.object({ id: z.string().min(1) }),
  public_user_data: z.object({ user_id: z.string().min(1) }),
  updated_at: z.number().finite().optional(),
});
