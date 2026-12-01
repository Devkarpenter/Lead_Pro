CREATE INDEX "organization_members_organization_id_is_active_created_at_id_idx"
  ON "organization_members"("organization_id", "is_active", "created_at", "id");
