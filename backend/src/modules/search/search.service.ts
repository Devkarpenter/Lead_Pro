import { errors, type estypes } from "@elastic/elasticsearch";

import { AppError } from "../../common/errors/app-error.js";
import { logger } from "../../common/logger.js";
import {
  elasticsearch,
  ensureLeadsIndex,
  leadsIndexName,
} from "../../infrastructure/elasticsearch/lead-index.js";
import { findLeadForIndex } from "./search.repository.js";
import {
  buildLeadSearchQuery,
  getLeadSearchSortField,
} from "./search.query.js";
import type { LeadSearchQuery } from "./search.schema.js";

type LeadIndexDocument = {
  id: string;
  organizationId: string;
  campaignId: string | null;
  assignedToUserId: string | null;
  assignedToName: string | null;
  assignedToEmail: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  designation: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  source: string | null;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
};

type LeadSearchResult = {
  leads: LeadIndexDocument[];
  total: number;
  page: number;
  limit: number;
  aggregations: LeadSearchAggregations | undefined;
};

type LeadSearchAggregations = Record<
  "statuses" | "sources" | "cities" | "assignedEmployees",
  estypes.AggregationsStringTermsAggregate
>;

function toIndexDocument(lead: NonNullable<Awaited<ReturnType<typeof findLeadForIndex>>>): LeadIndexDocument {
  const assignedUser = lead.assignedTo?.user;
  const assignedToName = assignedUser
    ? [assignedUser.firstName, assignedUser.lastName].filter(Boolean).join(" ") || null
    : null;

  return {
    id: lead.id,
    organizationId: lead.organizationId,
    campaignId: lead.campaignId,
    assignedToUserId: lead.assignedToUserId,
    assignedToName,
    assignedToEmail: assignedUser?.email ?? null,
    firstName: lead.firstName,
    lastName: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    company: lead.company,
    designation: lead.designation,
    city: lead.city,
    state: lead.state,
    country: lead.country,
    source: lead.source,
    status: lead.status,
    priority: lead.priority,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
  };
}

export async function indexLeadById(organizationId: string, leadId: string) {
  await ensureLeadsIndex();
  const lead = await findLeadForIndex(organizationId, leadId);
  if (!lead) {
    await deleteLeadDocument(leadId);
    return;
  }

  await elasticsearch.index({
    index: leadsIndexName,
    id: lead.id,
    document: toIndexDocument(lead),
  });
}

export async function deleteLeadDocument(leadId: string) {
  await ensureLeadsIndex();
  await elasticsearch.delete({
    index: leadsIndexName,
    id: leadId,
  });
}

export async function searchLeads(
  organizationId: string,
  query: LeadSearchQuery,
): Promise<LeadSearchResult> {
  try {
    await ensureLeadsIndex();
    const result = await elasticsearch.search<
      LeadIndexDocument,
      LeadSearchAggregations
    >({
      index: leadsIndexName,
      from: (query.page - 1) * query.limit,
      size: query.limit,
      track_total_hits: true,
      query: buildLeadSearchQuery(organizationId, query),
      sort: [
        { [getLeadSearchSortField(query.sortBy)]: { order: query.sortOrder } },
        { id: { order: "asc" } },
      ],
      aggs: {
        statuses: { terms: { field: "status", size: 10 } },
        sources: { terms: { field: "source.keyword", size: 50 } },
        cities: { terms: { field: "city.keyword", size: 50 } },
        assignedEmployees: {
          terms: { field: "assignedToUserId", size: 50 },
        },
      },
    });
    const hits = result.hits.hits.flatMap((hit) =>
      hit._source ? [hit._source] : [],
    );
    const total =
      typeof result.hits.total === "number"
        ? result.hits.total
        : (result.hits.total?.value ?? 0);

    return {
      leads: hits,
      total,
      page: query.page,
      limit: query.limit,
      aggregations: result.aggregations,
    };
  } catch (error) {
    if (!(error instanceof errors.ElasticsearchClientError)) throw error;
    logger.warn({ err: error }, "Elasticsearch lead search failed");
    throw new AppError(
      503,
      "SEARCH_UNAVAILABLE",
      "Lead search is temporarily unavailable.",
    );
  }
}

