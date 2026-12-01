ALTER TABLE "follow_ups"
ADD COLUMN "reminder_sent_at" TIMESTAMPTZ(6);

CREATE INDEX "follow_ups_status_due_at_reminder_sent_at_id_idx"
ON "follow_ups"("status", "due_at", "reminder_sent_at", "id");
