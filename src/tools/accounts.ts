import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_accounts",
    "List bookkeeping accounts for the current year",
    {
      ...companySlugParam,
      ...paginationParams,
      fromAccount: z.string().optional().describe("Filter from account code (e.g. '1000')"),
      toAccount: z.string().optional().describe("Filter to account code (e.g. '1999')"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/accounts`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_account",
    "Get a specific bookkeeping account",
    {
      ...companySlugParam,
      accountCode: z.string().describe("Account code (e.g. '1500' or '1500:10029')"),
    },
    async ({ companySlug, accountCode }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/accounts/${accountCode}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_list_account_balances",
    "List account balances for a given date (defaults to today). Amounts in cents (10050 = 100.50 NOK)",
    {
      ...companySlugParam,
      ...paginationParams,
      date: z.string().optional().describe("Balance date (yyyy-MM-dd, defaults to today)"),
      fromAccount: z.string().optional().describe("Filter from account code"),
      toAccount: z.string().optional().describe("Filter to account code"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/accountBalances`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_account_balance",
    "Get balance for a specific account. Amount in cents (10050 = 100.50 NOK)",
    {
      ...companySlugParam,
      accountCode: z.string().describe("Account code (e.g. '1500' or '1500:10029')"),
      date: z.string().optional().describe("Balance date (yyyy-MM-dd, defaults to today)"),
    },
    async ({ companySlug, accountCode, ...params }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/accountBalances/${accountCode}`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
