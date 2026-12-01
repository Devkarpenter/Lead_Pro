import type { OrganizationContext } from "../modules/auth/auth.types.js";

declare global {
  namespace Express {
    interface Locals {
      clerkUserId?: string;
      organization?: OrganizationContext;
    }
  }
}

export {};
