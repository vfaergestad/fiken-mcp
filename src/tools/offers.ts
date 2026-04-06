import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_offers",
    "List offers for a company",
    {
      ...companySlugParam,
      ...paginationParams,
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/offers`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_offer",
    "Get a specific offer",
    {
      ...companySlugParam,
      offerId: z.number().int().describe("Offer ID"),
    },
    async ({ companySlug, offerId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/offers/${offerId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_get_offer_counter",
    "Get the current offer counter value",
    { ...companySlugParam },
    async ({ companySlug }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/offers/counter`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_send_offer",
    "Send an offer",
    {
      ...companySlugParam,
      offerId: z.number().int().describe("Offer ID"),
      method: z.array(z.string()).describe("Delivery methods, e.g. ['email']"),
      recipientEmail: z.string().optional().describe("Override recipient email"),
      recipientName: z.string().optional().describe("Override recipient name"),
      message: z.string().optional().describe("Email message body"),
    },
    async ({ companySlug, ...body }) => {
      await client.post(`/companies/${companySlug}/offers/send`, body);
      return { content: [{ type: "text", text: "Offer sent successfully." }] };
    }
  );

  server.tool(
    "fiken_create_offer_from_draft",
    "Create a finalized offer from a draft",
    {
      ...companySlugParam,
      draftId: z.number().int().describe("Draft ID"),
    },
    async ({ companySlug, draftId }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/offers/drafts/${draftId}/createOffer`
      );
      const text = location
        ? `Offer created from draft. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
