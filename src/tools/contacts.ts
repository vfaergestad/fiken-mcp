import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  sortByParam,
  dateFilterParams,
} from "../formatting.js";

const addressSchema = z
  .object({
    streetAddress: z.string().optional(),
    streetAddressLine2: z.string().optional(),
    city: z.string().optional(),
    postCode: z.string().optional(),
    country: z.string().describe("Country name, e.g. 'Norway'"),
  })
  .optional()
  .describe("Address object");

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_contacts",
    "List contacts (customers/suppliers) for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...sortByParam,
      ...dateFilterParams("lastModified"),
      name: z.string().optional().describe("Filter by name (partial match)"),
      email: z.string().optional().describe("Filter by email"),
      organizationNumber: z.string().optional().describe("Filter by org number"),
      customerNumber: z.number().int().optional().describe("Filter by customer number"),
      supplierNumber: z.number().int().optional().describe("Filter by supplier number"),
      customer: z.boolean().optional().describe("Filter customers only"),
      supplier: z.boolean().optional().describe("Filter suppliers only"),
      inactive: z.boolean().optional().describe("Filter by active/inactive status"),
      group: z.string().optional().describe("Filter by customer group"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/contacts`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_contact",
    "Get details for a specific contact",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
    },
    async ({ companySlug, contactId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/contacts/${contactId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_contact",
    "Create a new contact (customer/supplier)",
    {
      ...companySlugParam,
      name: z.string().describe("Contact name (required)"),
      email: z.string().optional().describe("Email address"),
      organizationNumber: z.string().optional().describe("Organization number"),
      phoneNumber: z.string().optional().describe("Phone number"),
      customer: z.boolean().optional().describe("Is a customer"),
      supplier: z.boolean().optional().describe("Is a supplier"),
      bankAccountNumber: z.string().optional().describe("Bank account number (11 digits)"),
      currency: z.string().optional().describe("Default foreign currency (ISO 4217, e.g. 'USD')"),
      language: z.string().optional().describe("Document language: 'Norwegian' or 'English'"),
      daysUntilInvoicingDueDate: z
        .number()
        .int()
        .optional()
        .describe("Default days until invoice due date"),
      discount: z.number().optional().describe("Default discount percentage (0-100)"),
      address: addressSchema,
      groups: z.array(z.string()).optional().describe("Customer group names"),
      memberNumberString: z.string().optional().describe("Custom member number/ID"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/contacts`,
        body
      );
      const text = location
        ? `Contact created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_contact",
    "Update an existing contact",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
      name: z.string().describe("Contact name (required)"),
      email: z.string().optional().describe("Email address"),
      organizationNumber: z.string().optional().describe("Organization number"),
      phoneNumber: z.string().optional().describe("Phone number"),
      customer: z.boolean().optional().describe("Is a customer"),
      supplier: z.boolean().optional().describe("Is a supplier"),
      bankAccountNumber: z.string().optional().describe("Bank account number (11 digits)"),
      currency: z.string().optional().describe("Default foreign currency (ISO 4217)"),
      language: z.string().optional().describe("Document language: 'Norwegian' or 'English'"),
      daysUntilInvoicingDueDate: z
        .number()
        .int()
        .optional()
        .describe("Default days until invoice due date"),
      discount: z.number().optional().describe("Default discount percentage (0-100)"),
      address: addressSchema,
      groups: z.array(z.string()).optional().describe("Customer group names"),
      inactive: z.boolean().optional().describe("Whether contact is inactive"),
      memberNumberString: z.string().optional().describe("Custom member number/ID"),
    },
    async ({ companySlug, contactId, ...body }) => {
      const { data } = await client.put(
        `/companies/${companySlug}/contacts/${contactId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_delete_contact",
    "Delete (or deactivate) a contact",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
    },
    async ({ companySlug, contactId }) => {
      await client.delete(`/companies/${companySlug}/contacts/${contactId}`);
      return { content: [{ type: "text", text: "Contact deleted/deactivated successfully." }] };
    }
  );

  server.tool(
    "fiken_list_contact_persons",
    "List contact persons for a contact",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
    },
    async ({ companySlug, contactId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/contacts/${contactId}/contactPerson`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_contact_person",
    "Add a contact person to a contact",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
      name: z.string().describe("Contact person name"),
      email: z.string().describe("Contact person email"),
      phoneNumber: z.string().optional().describe("Phone number"),
      address: addressSchema,
    },
    async ({ companySlug, contactId, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/contacts/${contactId}/contactPerson`,
        body
      );
      const text = location
        ? `Contact person created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_contact_person",
    "Update a contact person",
    {
      ...companySlugParam,
      contactId: z.number().int().describe("Contact ID"),
      contactPersonId: z.number().int().describe("Contact person ID"),
      name: z.string().describe("Contact person name"),
      email: z.string().describe("Contact person email"),
      phoneNumber: z.string().optional().describe("Phone number"),
      address: addressSchema,
    },
    async ({ companySlug, contactId, contactPersonId, ...body }) => {
      const { data } = await client.put(
        `/companies/${companySlug}/contacts/${contactId}/contactPerson/${contactPersonId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
