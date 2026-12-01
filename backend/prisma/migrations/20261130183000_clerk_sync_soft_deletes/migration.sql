-- Allow Clerk users who authenticate without an email address.
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;

-- Retain Clerk timestamps and deletion state so webhook retries and late
-- deliveries do not silently reactivate deleted users or organizations.
ALTER TABLE "organizations"
  ADD COLUMN "clerk_updated_at" TIMESTAMPTZ(6),
  ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

ALTER TABLE "users"
  ADD COLUMN "clerk_updated_at" TIMESTAMPTZ(6),
  ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

ALTER TABLE "organization_members"
  ADD COLUMN "clerk_membership_id" TEXT,
  ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "clerk_updated_at" TIMESTAMPTZ(6);

CREATE UNIQUE INDEX "organization_members_clerk_membership_id_key"
  ON "organization_members"("clerk_membership_id");
