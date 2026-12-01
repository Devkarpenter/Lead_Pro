import assert from "node:assert/strict";
import { test } from "node:test";

import {
  leadCreateSchema,
  leadListQuerySchema,
  leadUpdateSchema,
} from "./leads.schema.js";

test("lead create rejects a client-supplied organization ID", () => {
  const result = leadCreateSchema.safeParse({
    firstName: "Ada",
    lastName: "Lovelace",
    organizationId: "00000000-0000-4000-8000-000000000001",
  });

  assert.equal(result.success, false);
});

test("lead update rejects payloads containing only blank optional fields", () => {
  const result = leadUpdateSchema.safeParse({ email: "" });

  assert.equal(result.success, false);
});

test("lead list applies defaults and rejects excessive page sizes", () => {
  const defaults = leadListQuerySchema.parse({});
  assert.equal(defaults.limit, 25);
  assert.equal(defaults.sortBy, "createdAt");

  assert.equal(leadListQuerySchema.safeParse({ limit: "101" }).success, false);
});
