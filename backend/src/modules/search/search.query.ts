import type { estypes } from "@elastic/elasticsearch";

import type { LeadSearchQuery } from "./search.schema.js";

export function getLeadSearchSortField(sortBy: LeadSearchQuery["sortBy"]) {
  return ["firstName", "lastName", "company"].includes(sortBy)
    ? `${sortBy}.keyword`
    : sortBy;
}

export function buildLeadSearchQuery(
  organizationId: string,
  query: LeadSearchQuery,
): estypes.QueryDslQueryContainer {
  const filters: estypes.QueryDslQueryContainer[] = [
    { term: { organizationId } },
  ];
  if (query.status) filters.push({ term: { status: query.status } });
  if (query.priority) filters.push({ term: { priority: query.priority } });
  if (query.source) filters.push({ term: { "source.keyword": query.source } });
  if (query.city) filters.push({ term: { "city.keyword": query.city } });
  if (query.assignedTo) {
    filters.push({ term: { assignedToUserId: query.assignedTo } });
  }

  const must: estypes.QueryDslQueryContainer[] = [];
  if (!query.q) {
    must.push({ match_all: {} });
  } else if (query.mode === "autocomplete") {
    must.push({
      multi_match: {
        query: query.q,
        type: "bool_prefix",
        fields: [
          "firstName.autocomplete",
          "firstName.autocomplete._2gram",
          "firstName.autocomplete._3gram",
          "lastName.autocomplete",
          "lastName.autocomplete._2gram",
          "lastName.autocomplete._3gram",
          "company.autocomplete",
          "company.autocomplete._2gram",
          "company.autocomplete._3gram",
        ],
      },
    });
  } else if (query.mode === "exact") {
    must.push({
      bool: {
        should: [
          { term: { "firstName.keyword": query.q } },
          { term: { "lastName.keyword": query.q } },
          { term: { "email.keyword": query.q } },
          { term: { "phone.keyword": query.q } },
          { term: { "company.keyword": query.q } },
          { term: { "designation.keyword": query.q } },
          { term: { "city.keyword": query.q } },
          { term: { "state.keyword": query.q } },
          { term: { "country.keyword": query.q } },
          { term: { "source.keyword": query.q } },
        ],
        minimum_should_match: 1,
      },
    });
  } else {
    must.push({
      multi_match: {
        query: query.q,
        type: "best_fields",
        fields: [
          "firstName",
          "lastName",
          "email",
          "phone",
          "company",
          "designation",
          "city",
          "state",
          "country",
          "source",
          "assignedToName",
        ],
        ...(query.mode === "fuzzy" ? { fuzziness: "AUTO" as const } : {}),
      },
    });
  }

  return { bool: { must, filter: filters } };
}
