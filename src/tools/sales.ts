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
  vatType: z
    .string()
    .describe("VAT type: NONE, HIGH, MEDIUM, RAW_FISH, LOW, EXEMPT_IMPORT_EXPORT, EXEMPT, OUTSIDE, EXEMPT_REVERSE"),
  netPrice: z.number().int().optional().describe("Net amount in NOK cents"),
  vat: z.number().int().optional().describe("VAT amount in NOK cents"),
  account: z.string().optional().describe("Income account code (e.g. '3000')"),
  netPriceInCurrency: z.number().int().optional().describe("Net amount in foreign currency cents"),
  vatInCurrency: z.number().int().optional().describe("VAT in foreign currency cents"),
});

const paymentSchema = z.object({
  amount: z.number().int().describe("Payment amount in cents"),
  account: z.string().describe("Bank account code (e.g. '1920:10001')"),
  date: z.string().describe("Payment date (yyyy-MM-dd)"),
  currency: z.string().optional().describe("ISO 4217 currency code"),
  fee: z.number().int().optional().describe("Payment fee in cents"),
});

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_sales",
    "List sales for a company. Amounts in cents",
    {
      ...companySlugParam,
      ...paginationParams,
      ...sortByParam,
      ...dateFilterParams("date"),
      ...dateFilterParams("lastModified"),
      saleNumber: z.string().optional().describe("Filter by sale number"),
      settled: z.boolean().optional().describe("Filter by settled status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/sales`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_sale",
    "Get details for a specific sale",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
    },
    async ({ companySlug, saleId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/sales/${saleId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_sale",
    "Create a new sale. Amounts in cents (10000 = 100.00 NOK)",
    {
      ...companySlugParam,
      date: z.string().describe("Sale date (yyyy-MM-dd)"),
      kind: z.enum(["cash_sale", "invoice", "external_invoice"]).describe("Sale type"),
      lines: z.array(orderLineSchema).min(1).describe("Sale order lines"),
      currency: z.string().describe("ISO 4217 currency code (e.g. 'NOK')"),
      paid: z.boolean().describe("Whether the sale is paid"),
      saleNumber: z.string().optional().describe("Sale identifier"),
      customerId: z.number().int().optional().describe("Customer contact ID"),
      dueDate: z.string().optional().describe("Due date (yyyy-MM-dd)"),
      kid: z.string().optional().describe("Norwegian KID number"),
      paymentAccount: z.string().optional().describe("Payment account (e.g. '1920:10001')"),
      paymentDate: z.string().optional().describe("Payment date (yyyy-MM-dd)"),
      paymentFee: z.number().int().optional().describe("Payment fee in cents"),
      projectId: z.number().int().optional().describe("Project ID"),
      totalPaid: z.number().int().optional().describe("Total paid in NOK cents"),
      totalPaidInCurrency: z.number().int().optional().describe("Total paid in foreign currency cents"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/sales`,
        body
      );
      const text = location
        ? `Sale created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_delete_sale",
    "Mark a sale as deleted",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
      description: z.string().describe("Reason for deletion"),
    },
    async ({ companySlug, saleId, description }) => {
      await client.patch(
        `/companies/${companySlug}/sales/${saleId}/delete`,
        undefined,
        { description }
      );
      return { content: [{ type: "text", text: "Sale marked as deleted." }] };
    }
  );

  server.tool(
    "fiken_settle_sale",
    "Mark a sale as settled",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
      settledDate: z.string().describe("Settlement date (yyyy-MM-dd)"),
    },
    async ({ companySlug, saleId, settledDate }) => {
      await client.patch(
        `/companies/${companySlug}/sales/${saleId}/settled`,
        { settledDate }
      );
      return { content: [{ type: "text", text: "Sale marked as settled." }] };
    }
  );

  server.tool(
    "fiken_write_off_sale",
    "Write off a sale (tapsføring)",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
      writeOffDate: z.string().describe("Write-off date (yyyy-MM-dd)"),
    },
    async ({ companySlug, saleId, writeOffDate }) => {
      await client.patch(
        `/companies/${companySlug}/sales/${saleId}/writeOff`,
        { writeOffDate }
      );
      return { content: [{ type: "text", text: "Sale written off." }] };
    }
  );

  server.tool(
    "fiken_list_sale_payments",
    "List payments for a sale",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
    },
    async ({ companySlug, saleId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/sales/${saleId}/payments`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_sale_payment",
    "Add a payment to a sale. Amount in cents",
    {
      ...companySlugParam,
      saleId: z.number().int().describe("Sale ID"),
      ...paymentSchema.shape,
    },
    async ({ companySlug, saleId, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/sales/${saleId}/payments`,
        body
      );
      const text = location
        ? `Payment added. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
