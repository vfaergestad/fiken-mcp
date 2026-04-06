import { z } from "zod";
import type { PaginationInfo } from "./api-client.js";

export function formatPaginationSummary(p: PaginationInfo): string {
  return `Page ${p.page + 1} of ${p.pageCount} (${p.resultCount} total results)`;
}

export function formatResponse(data: unknown, pagination?: PaginationInfo): string {
  const parts: string[] = [];
  if (pagination) {
    parts.push(formatPaginationSummary(pagination));
    parts.push("");
  }
  parts.push(JSON.stringify(data, null, 2));
  return parts.join("\n");
}

// Reusable zod schema fragments

export const paginationParams = {
  page: z.number().int().min(0).optional().describe("Page number (0-based, default 0)"),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .describe("Items per page (1-100, default 25)"),
};

export const companySlugParam = {
  companySlug: z.string().describe("Company slug (use fiken_list_companies to find it)"),
};

export function dateFilterParams(prefix: string) {
  return {
    [prefix]: z.string().optional().describe(`Exact date filter (yyyy-MM-dd)`),
    [`${prefix}Le`]: z.string().optional().describe(`Date <= value (yyyy-MM-dd)`),
    [`${prefix}Lt`]: z.string().optional().describe(`Date < value (yyyy-MM-dd)`),
    [`${prefix}Ge`]: z.string().optional().describe(`Date >= value (yyyy-MM-dd)`),
    [`${prefix}Gt`]: z.string().optional().describe(`Date > value (yyyy-MM-dd)`),
  };
}

export const sortByParam = {
  sortBy: z.string().optional().describe("Sort field and direction, e.g. 'name asc'"),
};
