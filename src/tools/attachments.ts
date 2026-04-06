import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, companySlugParam } from "../formatting.js";

const resourcePaths: Record<string, (companySlug: string, id: string) => string> = {
  invoice: (s, id) => `/companies/${s}/invoices/${id}/attachments`,
  sale: (s, id) => `/companies/${s}/sales/${id}/attachments`,
  purchase: (s, id) => `/companies/${s}/purchases/${id}/attachments`,
  journalEntry: (s, id) => `/companies/${s}/journalEntries/${id}/attachments`,
  contact: (s, id) => `/companies/${s}/contacts/${id}/attachments`,
  invoiceDraft: (s, id) => `/companies/${s}/invoices/drafts/${id}/attachments`,
  saleDraft: (s, id) => `/companies/${s}/sales/drafts/${id}/attachments`,
  purchaseDraft: (s, id) => `/companies/${s}/purchases/drafts/${id}/attachments`,
  creditNoteDraft: (s, id) => `/companies/${s}/creditNotes/drafts/${id}/attachments`,
  offerDraft: (s, id) => `/companies/${s}/offers/drafts/${id}/attachments`,
  orderConfirmationDraft: (s, id) =>
    `/companies/${s}/orderConfirmations/drafts/${id}/attachments`,
};

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_get_attachments",
    "Get attachments for any resource (invoice, sale, purchase, journal entry, contact, or draft)",
    {
      ...companySlugParam,
      resourceType: z
        .enum([
          "invoice",
          "sale",
          "purchase",
          "journalEntry",
          "contact",
          "invoiceDraft",
          "saleDraft",
          "purchaseDraft",
          "creditNoteDraft",
          "offerDraft",
          "orderConfirmationDraft",
        ])
        .describe("Type of resource to get attachments for"),
      resourceId: z.string().describe("ID of the resource"),
    },
    async ({ companySlug, resourceType, resourceId }) => {
      const pathFn = resourcePaths[resourceType];
      const { data } = await client.get(pathFn(companySlug, resourceId));
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
