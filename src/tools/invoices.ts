import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  dateFilterParams,
} from "../formatting.js";

const invoiceLineSchema = z.object({
  productId: z.number().int().optional().describe("Product ID (optional if description provided)"),
  description: z.string().optional().describe("Line description"),
  comment: z.string().optional().describe("Additional comment printed on invoice"),
  unitPrice: z.number().int().optional().describe("Net price per unit in cents"),
  quantity: z.number().optional().describe("Number of units"),
  discount: z.number().optional().describe("Discount percentage (0-100)"),
  vatType: z
    .string()
    .optional()
    .describe(
      "VAT type: HIGH, MEDIUM, LOW, EXEMPT, EXEMPT_IMPORT_EXPORT, EXEMPT_REVERSE, OUTSIDE, NONE"
    ),
  incomeAccount: z.string().optional().describe("Income account code (e.g. '3000')"),
});

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_invoices",
    "List invoices for a company. Amounts in cents (10050 = 100.50 NOK)",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("issueDate"),
      ...dateFilterParams("dueDate"),
      ...dateFilterParams("lastModified"),
      customerId: z.number().int().optional().describe("Filter by customer contact ID"),
      settled: z.boolean().optional().describe("Filter by settled status"),
      orderReference: z.string().optional().describe("Filter by order reference"),
      invoiceNumber: z.string().optional().describe("Filter by invoice number"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/invoices`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_invoice",
    "Get details for a specific invoice",
    {
      ...companySlugParam,
      invoiceId: z.number().int().describe("Invoice ID"),
    },
    async ({ companySlug, invoiceId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/invoices/${invoiceId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_invoice",
    "Create a new invoice. Amounts in cents (e.g. unitPrice: 10000 = 100.00 NOK)",
    {
      ...companySlugParam,
      issueDate: z.string().describe("Issue date (yyyy-MM-dd)"),
      dueDate: z.string().describe("Due date (yyyy-MM-dd)"),
      customerId: z.number().int().describe("Customer contact ID"),
      bankAccountCode: z.string().describe("Bank account code (e.g. '1920:10002')"),
      cash: z.boolean().describe("Is this a cash invoice"),
      lines: z
        .array(invoiceLineSchema)
        .min(1)
        .describe("Invoice lines"),
      currency: z.string().optional().describe("ISO 4217 currency code (default NOK)"),
      ourReference: z.string().optional().describe("Our reference"),
      yourReference: z.string().optional().describe("Your reference"),
      orderReference: z.string().optional().describe("EHF order reference"),
      invoiceText: z.string().optional().describe("Text printed on invoice"),
      contactPersonId: z.number().int().optional().describe("Contact person ID"),
      paymentAccount: z.string().optional().describe("Payment account for cash invoices"),
      projectId: z.number().int().optional().describe("Associated project ID"),
      uuid: z.string().optional().describe("Custom UUID for idempotency"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/invoices`,
        body
      );
      const text = location
        ? `Invoice created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_invoice",
    "Update invoice (due date or mark as sent manually)",
    {
      ...companySlugParam,
      invoiceId: z.number().int().describe("Invoice ID"),
      dueDate: z.string().optional().describe("New due date (yyyy-MM-dd)"),
      sentManually: z.boolean().optional().describe("Mark as sent manually"),
    },
    async ({ companySlug, invoiceId, ...body }) => {
      const { data } = await client.patch(
        `/companies/${companySlug}/invoices/${invoiceId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_send_invoice",
    "Send an invoice via email, EHF, etc.",
    {
      ...companySlugParam,
      invoiceId: z.number().int().describe("Invoice ID to send"),
      method: z
        .array(z.string())
        .describe("Delivery methods, e.g. ['email'], ['ehf'], ['email', 'ehf']"),
      includeDocumentAttachments: z
        .boolean()
        .optional()
        .describe("Include invoice attachments"),
      recipientEmail: z.string().optional().describe("Override recipient email"),
      recipientName: z.string().optional().describe("Override recipient name"),
      message: z.string().optional().describe("Email message body"),
    },
    async ({ companySlug, ...body }) => {
      await client.post(`/companies/${companySlug}/invoices/send`, body);
      return { content: [{ type: "text", text: "Invoice sent successfully." }] };
    }
  );

  server.tool(
    "fiken_get_invoice_counter",
    "Get the current invoice counter value",
    { ...companySlugParam },
    async ({ companySlug }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/invoices/counter`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_list_invoice_drafts",
    "List invoice drafts",
    {
      ...companySlugParam,
      ...paginationParams,
      orderReference: z.string().optional().describe("Filter by order reference"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/invoices/drafts`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_invoice_draft",
    "Get a specific invoice draft",
    {
      ...companySlugParam,
      draftId: z.number().int().describe("Draft ID"),
    },
    async ({ companySlug, draftId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/invoices/drafts/${draftId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_invoice_from_draft",
    "Create a finalized invoice from a draft",
    {
      ...companySlugParam,
      draftId: z.number().int().describe("Draft ID to convert to invoice"),
    },
    async ({ companySlug, draftId }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/invoices/drafts/${draftId}/createInvoice`
      );
      const text = location
        ? `Invoice created from draft. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
