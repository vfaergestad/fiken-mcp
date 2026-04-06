import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  dateFilterParams,
} from "../formatting.js";

const creditNoteLineSchema = z.object({
  productId: z.number().int().optional().describe("Product ID"),
  description: z.string().optional().describe("Line description"),
  comment: z.string().optional().describe("Additional comment"),
  unitPrice: z.number().int().optional().describe("Net price per unit in cents"),
  quantity: z.number().optional().describe("Number of units"),
  discount: z.number().optional().describe("Discount percentage (0-100)"),
  vatType: z.string().optional().describe("VAT type: HIGH, MEDIUM, LOW, EXEMPT, NONE, etc."),
  incomeAccount: z.string().optional().describe("Income account code"),
});

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_credit_notes",
    "List credit notes for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("issueDate"),
      ...dateFilterParams("lastModified"),
      customerId: z.number().int().optional().describe("Filter by customer contact ID"),
      settled: z.boolean().optional().describe("Filter by settled status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/creditNotes`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_credit_note",
    "Get a specific credit note",
    {
      ...companySlugParam,
      creditNoteId: z.number().int().describe("Credit note ID"),
    },
    async ({ companySlug, creditNoteId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/creditNotes/${creditNoteId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_full_credit_note",
    "Create a full credit note for an invoice (credits the entire invoice)",
    {
      ...companySlugParam,
      issueDate: z.string().describe("Issue date (yyyy-MM-dd)"),
      invoiceId: z.number().int().describe("Invoice ID to fully credit"),
      creditNoteText: z.string().optional().describe("Credit note text (max 500 chars)"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/creditNotes/full`,
        body
      );
      const text = location
        ? `Full credit note created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_create_partial_credit_note",
    "Create a partial credit note with specific lines",
    {
      ...companySlugParam,
      issueDate: z.string().describe("Issue date (yyyy-MM-dd)"),
      lines: z.array(creditNoteLineSchema).min(1).describe("Credit note lines"),
      invoiceId: z.number().int().optional().describe("Associated invoice ID"),
      contactId: z.number().int().optional().describe("Contact ID"),
      contactPersonId: z.number().int().optional().describe("Contact person ID"),
      creditNoteText: z.string().optional().describe("Credit note text"),
      ourReference: z.string().optional(),
      yourReference: z.string().optional(),
      orderReference: z.string().optional(),
      currency: z.string().optional().describe("ISO 4217 currency code"),
      project: z.number().int().optional().describe("Project ID"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/creditNotes/partial`,
        body
      );
      const text = location
        ? `Partial credit note created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_send_credit_note",
    "Send a credit note",
    {
      ...companySlugParam,
      creditNoteId: z.number().int().describe("Credit note ID"),
      method: z.array(z.string()).describe("Delivery methods, e.g. ['email']"),
      recipientEmail: z.string().optional().describe("Override recipient email"),
      recipientName: z.string().optional().describe("Override recipient name"),
      message: z.string().optional().describe("Email message body"),
    },
    async ({ companySlug, ...body }) => {
      await client.post(`/companies/${companySlug}/creditNotes/send`, body);
      return { content: [{ type: "text", text: "Credit note sent successfully." }] };
    }
  );

  server.tool(
    "fiken_get_credit_note_counter",
    "Get the current credit note counter value",
    { ...companySlugParam },
    async ({ companySlug }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/creditNotes/counter`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_list_credit_note_drafts",
    "List credit note drafts",
    {
      ...companySlugParam,
      ...paginationParams,
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/creditNotes/drafts`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_create_credit_note_from_draft",
    "Create a finalized credit note from a draft",
    {
      ...companySlugParam,
      draftId: z.number().int().describe("Draft ID"),
    },
    async ({ companySlug, draftId }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/creditNotes/drafts/${draftId}/createCreditNote`
      );
      const text = location
        ? `Credit note created from draft. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
