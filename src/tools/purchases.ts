import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  dateFilterParams,
  sortByParam,
} from "../formatting.js";

const orderLineSchema = z.object({
  description: z.string().describe("Line description"),
  vatType: z.string().describe(
    "VAT type: NONE, HIGH, MEDIUM, RAW_FISH, LOW, HIGH_DIRECT, HIGH_BASIS, MEDIUM_DIRECT, MEDIUM_BASIS, etc."
  ),
  netPrice: z.number().int().optional().describe("Net amount in NOK cents"),
  vat: z.number().int().optional().describe("VAT amount in NOK cents"),
  account: z.string().optional().describe("Expense account code (e.g. '4000')"),
  netPriceInCurrency: z.number().int().optional().describe("Net amount in foreign currency cents"),
  vatInCurrency: z.number().int().optional().describe("VAT in foreign currency cents"),
  projectId: z.number().int().optional().describe("Project ID for this line"),
});

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_purchases",
    "List purchases for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...sortByParam,
      ...dateFilterParams("date"),
      ...dateFilterParams("lastModified"),
      paid: z.boolean().optional().describe("Filter by paid status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/purchases`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_purchase",
    "Get details for a specific purchase",
    {
      ...companySlugParam,
      purchaseId: z.number().int().describe("Purchase ID"),
    },
    async ({ companySlug, purchaseId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/purchases/${purchaseId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_purchase",
    "Create a new purchase. Amounts in cents (10000 = 100.00 NOK)",
    {
      ...companySlugParam,
      date: z.string().describe("Purchase date (yyyy-MM-dd)"),
      kind: z.enum(["cash_purchase", "supplier"]).describe("Purchase type"),
      lines: z.array(orderLineSchema).min(1).describe("Purchase order lines"),
      currency: z.string().describe("ISO 4217 currency code (e.g. 'NOK')"),
      paid: z.boolean().describe("Whether the purchase is paid"),
      identifier: z.string().optional().describe("Invoice number or identifier"),
      dueDate: z.string().optional().describe("Due date (yyyy-MM-dd)"),
      supplierId: z.number().int().optional().describe("Supplier contact ID (required if kind=supplier)"),
      paymentAccount: z.string().optional().describe("Payment account (e.g. '1920:10001')"),
      paymentDate: z.string().optional().describe("Payment date (yyyy-MM-dd)"),
      paymentAmountInNok: z.number().int().optional().describe("Actual NOK amount paid (for foreign currency)"),
      kid: z.string().optional().describe("Norwegian KID number"),
      projectId: z.number().int().optional().describe("Project ID"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/purchases`,
        body
      );
      const text = location
        ? `Purchase created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_delete_purchase",
    "Mark a purchase as deleted",
    {
      ...companySlugParam,
      purchaseId: z.number().int().describe("Purchase ID"),
      description: z.string().describe("Reason for deletion"),
    },
    async ({ companySlug, purchaseId, description }) => {
      await client.patch(
        `/companies/${companySlug}/purchases/${purchaseId}/delete`,
        undefined,
        { description }
      );
      return { content: [{ type: "text", text: "Purchase marked as deleted." }] };
    }
  );

  server.tool(
    "fiken_list_purchase_payments",
    "List payments for a purchase",
    {
      ...companySlugParam,
      purchaseId: z.number().int().describe("Purchase ID"),
    },
    async ({ companySlug, purchaseId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/purchases/${purchaseId}/payments`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_purchase_payment",
    "Add a payment to a purchase. Amount in cents",
    {
      ...companySlugParam,
      purchaseId: z.number().int().describe("Purchase ID"),
      amount: z.number().int().describe("Payment amount in cents"),
      account: z.string().describe("Bank account code (e.g. '1920:10001')"),
      date: z.string().describe("Payment date (yyyy-MM-dd)"),
      currency: z.string().optional().describe("ISO 4217 currency code"),
      fee: z.number().int().optional().describe("Payment fee in cents"),
    },
    async ({ companySlug, purchaseId, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/purchases/${purchaseId}/payments`,
        body
      );
      const text = location
        ? `Payment added. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
