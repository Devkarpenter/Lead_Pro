import assert from "node:assert/strict";
import { test } from "node:test";

import { leadSearchQuerySchema } from "./search.schema.js";
import { buildLeadSearchQuery } from "./search.query.js";

test("lead search defaults to fuzzy matching and bounded pagination", () => {
  const result = leadSearchQuerySchema.parse({});

  assert.equal(result.mode, "fuzzy");
  assert.equal(result.page, 1);
  assert.equal(result.limit, 25);
});

test("lead search supports exact and autocomplete modes", () => {
  assert.equal(
    leadSearchQuerySchema.parse({ q: "Ada", mode: "exact" }).mode,
    "exact",
  );
  assert.equal(
    leadSearchQuerySchema.parse({ q: "Ada", mode: "autocomplete" }).mode,
    "autocomplete",
  );
});

test("lead search rejects oversized pagination", () => {
  assert.equal(leadSearchQuerySchema.safeParse({ page: "101" }).success, false);
  assert.equal(leadSearchQuerySchema.safeParse({ limit: "101" }).success, false);
});

test("lead search always scopes its Elasticsearch query to the active organization", () => {
  const query = buildLeadSearchQuery(
    "00000000-0000-4000-8000-000000000001",
    leadSearchQuerySchema.parse({ status: "NEW" }),
  );

  assert.ok(query.bool && !Array.isArray(query.bool));
  assert.deepEqual(query.bool.filter, [
    { term: { organizationId: "00000000-0000-4000-8000-000000000001" } },
    { term: { status: "NEW" } },
  ]);
});
