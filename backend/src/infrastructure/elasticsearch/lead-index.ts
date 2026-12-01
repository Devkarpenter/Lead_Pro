import { errors } from "@elastic/elasticsearch";
import { elasticsearch } from "./client.js";

export const leadsIndexName = "leads";
export { elasticsearch };

let indexInitialization: Promise<void> | undefined;

function isIndexAlreadyExistsError(error: unknown) {
  if (typeof error !== "object" || error === null || !("meta" in error)) {
    return false;
  }
  const meta = error.meta;
  if (typeof meta !== "object" || meta === null || !("body" in meta)) {
    return false;
  }
  const body = meta.body;
  if (typeof body !== "object" || body === null || !("error" in body)) {
    return false;
  }
  const details = body.error;
  return (
    typeof details === "object" &&
    details !== null &&
    "type" in details &&
    details.type === "resource_already_exists_exception"
  );
}

async function createLeadsIndex() {
  const exists = await elasticsearch.indices.exists({ index: leadsIndexName });
  if (exists) return;

  try {
    await elasticsearch.indices.create({
      index: leadsIndexName,
      mappings: {
        dynamic: "strict",
        properties: {
          id: { type: "keyword" },
          organizationId: { type: "keyword" },
          campaignId: { type: "keyword" },
          assignedToUserId: { type: "keyword" },
          assignedToName: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          assignedToEmail: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          firstName: {
            type: "text",
            fields: {
              keyword: { type: "keyword" },
              autocomplete: { type: "search_as_you_type" },
            },
          },
          lastName: {
            type: "text",
            fields: {
              keyword: { type: "keyword" },
              autocomplete: { type: "search_as_you_type" },
            },
          },
          email: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          phone: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          company: {
            type: "text",
            fields: {
              keyword: { type: "keyword" },
              autocomplete: { type: "search_as_you_type" },
            },
          },
          designation: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          city: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          state: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          country: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          source: {
            type: "text",
            fields: { keyword: { type: "keyword" } },
          },
          status: { type: "keyword" },
          priority: { type: "keyword" },
          createdAt: { type: "date" },
          updatedAt: { type: "date" },
        },
      },
    });
  } catch (error) {
    if (
      !(error instanceof errors.ResponseError) ||
      !isIndexAlreadyExistsError(error)
    ) {
      throw error;
    }
  }
}

export function ensureLeadsIndex() {
  if (!indexInitialization) {
    indexInitialization = createLeadsIndex().catch((error: unknown) => {
      indexInitialization = undefined;
      throw error;
    });
  }
  return indexInitialization;
}

