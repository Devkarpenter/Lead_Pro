import assert from "node:assert/strict";
import { test } from "node:test";

import { AppError } from "../../common/errors/app-error.js";
import { parseLeadImportCsv } from "./lead-import-csv.js";

test("CSV import trims fields and leaves optional blank values unset", () => {
  const leads = parseLeadImportCsv("firstName,lastName,email\n Ada , Lovelace ,\n");

  assert.equal(leads.length, 1);
  assert.equal(leads[0]?.firstName, "Ada");
  assert.equal(leads[0]?.email, undefined);
});

test("CSV import rejects tenant fields and invalid rows before queueing", () => {
  assert.throws(
    () =>
      parseLeadImportCsv(
        "firstName,lastName,organizationId\nAda,Lovelace,00000000-0000-4000-8000-000000000001\n",
      ),
    AppError,
  );
  assert.throws(
    () => parseLeadImportCsv("firstName,lastName,email\nAda,Lovelace,not-an-email\n"),
    AppError,
  );
});

test("CSV import enforces its row limit", () => {
  const rows = Array.from({ length: 1_001 }, () => "Ada,Lovelace").join("\n");
  assert.throws(
    () => parseLeadImportCsv(`firstName,lastName\n${rows}`),
    (error: unknown) =>
      error instanceof AppError && error.code === "CSV_ROW_LIMIT_EXCEEDED",
  );
});
