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
    "fiken_list_products",
    "List products for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("lastModified"),
      ...dateFilterParams("createdDate"),
      name: z.string().optional().describe("Filter by product name"),
      productNumber: z.string().optional().describe("Filter by product number"),
      active: z.boolean().optional().describe("Filter by active status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/products`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_product",
    "Get a specific product",
    {
      ...companySlugParam,
      productId: z.number().int().describe("Product ID"),
    },
    async ({ companySlug, productId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/products/${productId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_product",
    "Create a new product. unitPrice in cents (300000 = 3000.00 NOK)",
    {
      ...companySlugParam,
      name: z.string().describe("Product name"),
      incomeAccount: z.string().describe("Income account code (e.g. '3000')"),
      vatType: z
        .string()
        .describe("VAT type: HIGH, MEDIUM, LOW, EXEMPT, EXEMPT_IMPORT_EXPORT, EXEMPT_REVERSE, OUTSIDE, NONE"),
      active: z.boolean().describe("Whether the product is active"),
      unitPrice: z.number().int().optional().describe("Net unit price in cents"),
      productNumber: z.string().optional().describe("Product number"),
      stock: z.number().optional().describe("Stock quantity"),
      note: z.string().optional().describe("Additional note (max 200 chars)"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/products`,
        body
      );
      const text = location
        ? `Product created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_product",
    "Update an existing product",
    {
      ...companySlugParam,
      productId: z.number().int().describe("Product ID"),
      name: z.string().describe("Product name"),
      incomeAccount: z.string().describe("Income account code (e.g. '3000')"),
      vatType: z.string().describe("VAT type: HIGH, MEDIUM, LOW, EXEMPT, NONE, etc."),
      active: z.boolean().describe("Whether the product is active"),
      unitPrice: z.number().int().optional().describe("Net unit price in cents"),
      productNumber: z.string().optional().describe("Product number"),
      stock: z.number().optional().describe("Stock quantity"),
      note: z.string().optional().describe("Additional note"),
    },
    async ({ companySlug, productId, ...body }) => {
      const { data } = await client.put(
        `/companies/${companySlug}/products/${productId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_product_sales_report",
    "Generate a product sales report for a date range",
    {
      ...companySlugParam,
      from: z.string().describe("Start date (yyyy-MM-dd, inclusive)"),
      to: z.string().describe("End date (yyyy-MM-dd, inclusive)"),
    },
    async ({ companySlug, ...body }) => {
      const { data } = await client.post(
        `/companies/${companySlug}/products/salesReport`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
