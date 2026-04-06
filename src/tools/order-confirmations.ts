import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_order_confirmations",
    "List order confirmations for a company",
    {
      ...companySlugParam,
      ...paginationParams,
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/orderConfirmations`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_order_confirmation",
    "Get a specific order confirmation",
    {
      ...companySlugParam,
      confirmationId: z.number().int().describe("Order confirmation ID"),
    },
    async ({ companySlug, confirmationId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/orderConfirmations/${confirmationId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_get_order_confirmation_counter",
    "Get the current order confirmation counter value",
    { ...companySlugParam },
    async ({ companySlug }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/orderConfirmations/counter`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_invoice_draft_from_confirmation",
    "Create an invoice draft from an order confirmation",
    {
      ...companySlugParam,
      confirmationId: z.number().int().describe("Order confirmation ID"),
    },
    async ({ companySlug, confirmationId }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/orderConfirmations/${confirmationId}/createInvoiceDraft`
      );
      const text = location
        ? `Invoice draft created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
