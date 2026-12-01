import { parse } from "csv-parse/sync";

import { AppError } from "../../common/errors/app-error.js";
import { leadCreateSchema, type LeadCreateInput } from "./leads.schema.js";

export const leadCsvHeaders = [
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
  "status",
  "priority",
  "campaignId",
] as const;
const maxImportRows = 1_000;

export function parseLeadImportCsv(csv: string): LeadCreateInput[] {
  let rows: string[][];
  try {
    rows = parse(csv, {
      bom: true,
      skip_empty_lines: true,
      trim: true,
      max_record_size: 16_384,
    });
  } catch {
    throw new AppError(400, "INVALID_CSV", "The uploaded CSV is malformed.");
  }

  const [headers, ...records] = rows;
  if (
    !headers ||
    headers.length === 0 ||
    headers.some((header) => !leadCsvHeaders.includes(header as (typeof leadCsvHeaders)[number])) ||
    new Set(headers).size !== headers.length ||
    !headers.includes("firstName") ||
    !headers.includes("lastName")
  ) {
    throw new AppError(
      400,
      "INVALID_CSV_HEADERS",
      `CSV headers must include firstName and lastName and use only: ${leadCsvHeaders.join(", ")}.`,
    );
  }
  if (records.length === 0) {
    throw new AppError(400, "EMPTY_CSV", "The CSV contains no lead records.");
  }
  if (records.length > maxImportRows) {
    throw new AppError(
      400,
      "CSV_ROW_LIMIT_EXCEEDED",
      `A maximum of ${maxImportRows} leads may be imported at once.`,
    );
  }
  if (records.some((record) => record.length !== headers.length)) {
    throw new AppError(400, "INVALID_CSV_ROW", "Each CSV row must match the header column count.");
  }

  const validatedRows: LeadCreateInput[] = [];
  for (const [index, record] of records.entries()) {
    const raw = Object.fromEntries(
      headers.map((header, columnIndex) => [
        header,
        record[columnIndex]?.trim() || undefined,
      ]),
    );
    const result = leadCreateSchema.safeParse(raw);
    if (!result.success) {
      const detail = result.error.issues
        .map(({ path, message }) => `${path.join(".")}: ${message}`)
        .join("; ");
      throw new AppError(
        400,
        "INVALID_CSV_ROW",
        `CSV row ${index + 2} is invalid: ${detail}`,
      );
    }
    validatedRows.push(result.data);
  }

  return validatedRows;
}
