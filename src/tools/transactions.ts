import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  dateFilterParams,
} from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_transactions",
    "List transactions for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("lastModified"),
      ...dateFilterParams("createdDate"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/transactions`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_transaction",
    "Get a specific transaction",
    {
      ...companySlugParam,
      transactionId: z.number().int().describe("Transaction ID"),
    },
    async ({ companySlug, transactionId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/transactions/${transactionId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_delete_transaction",
    "Mark a transaction as deleted (creates a reverse transaction)",
    {
      ...companySlugParam,
      transactionId: z.number().int().describe("Transaction ID"),
      description: z.string().describe("Reason for deletion"),
    },
    async ({ companySlug, transactionId, description }) => {
      await client.patch(
        `/companies/${companySlug}/transactions/${transactionId}/delete`,
        undefined,
        { description }
      );
      return { content: [{ type: "text", text: "Transaction marked as deleted." }] };
    }
  );
}
