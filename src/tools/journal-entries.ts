import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  dateFilterParams,
} from "../formatting.js";

const journalEntryLineSchema = z.object({
  amount: z
    .number()
    .int()
    .describe("Amount in cents. Net (excl VAT) for debit lines, gross (incl VAT) for credit lines"),
  debitAccount: z.string().optional().describe("Debit account code"),
  debitVatCode: z.number().int().optional().describe("Debit VAT code"),
  creditAccount: z.string().optional().describe("Credit account code"),
  creditVatCode: z.number().int().optional().describe("Credit VAT code"),
});

const journalEntrySchema = z.object({
  description: z.string().describe("Journal entry description (max 200 chars)"),
  date: z.string().describe("Entry date (yyyy-MM-dd)"),
  lines: z.array(journalEntryLineSchema).min(1).describe("Journal entry lines"),
});

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_journal_entries",
    "List journal entries for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("date"),
      ...dateFilterParams("lastModified"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/journalEntries`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_journal_entry",
    "Get a specific journal entry",
    {
      ...companySlugParam,
      journalEntryId: z.number().int().describe("Journal entry ID"),
    },
    async ({ companySlug, journalEntryId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/journalEntries/${journalEntryId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_general_journal_entry",
    "Create a general journal entry (fri postering). Amounts in cents",
    {
      ...companySlugParam,
      description: z.string().optional().describe("Overall description"),
      open: z
        .boolean()
        .optional()
        .describe("Open entries can be deleted without counter-transaction (default: false/closed)"),
      journalEntries: z.array(journalEntrySchema).min(1).describe("Journal entries to create"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/generalJournalEntries`,
        body
      );
      const text = location
        ? `Journal entry created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
