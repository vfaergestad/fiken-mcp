import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_bank_accounts",
    "List bank accounts for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      inactive: z.boolean().optional().describe("Include inactive bank accounts"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/bankAccounts`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_bank_account",
    "Get a specific bank account",
    {
      ...companySlugParam,
      bankAccountId: z.number().int().describe("Bank account ID"),
    },
    async ({ companySlug, bankAccountId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/bankAccounts/${bankAccountId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_bank_account",
    "Create a new bank account",
    {
      ...companySlugParam,
      name: z.string().describe("Bank account name"),
      bankAccountNumber: z.string().describe("Bank account number (11 digits)"),
      type: z
        .enum(["normal", "tax_deduction", "foreign", "credit_card"])
        .describe("Bank account type"),
      bic: z.string().optional().describe("BIC/SWIFT code"),
      iban: z.string().optional().describe("IBAN"),
      foreignService: z.string().optional().describe("Foreign bank service name"),
      inactive: z.boolean().optional().describe("Whether account is inactive"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/bankAccounts`,
        body
      );
      const text = location
        ? `Bank account created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_list_bank_balances",
    "List bank balances for a company. Amounts in cents (250000 = 2500.00 NOK)",
    {
      ...companySlugParam,
      ...paginationParams,
      date: z.string().optional().describe("Balance date (yyyy-MM-dd)"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/bankBalances`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );
}
