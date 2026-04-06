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
    "fiken_list_time_entries",
    "List time entries for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...dateFilterParams("date"),
      projectId: z.number().int().optional().describe("Filter by project ID"),
      activityId: z.number().int().optional().describe("Filter by activity ID"),
      timeUserId: z.number().int().optional().describe("Filter by time user ID"),
      invoiced: z.boolean().optional().describe("Filter by invoiced status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/timeEntries`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_time_entry",
    "Get a specific time entry",
    {
      ...companySlugParam,
      timeEntryId: z.number().int().describe("Time entry ID"),
    },
    async ({ companySlug, timeEntryId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/timeEntries/${timeEntryId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_time_entry",
    "Create a new time entry",
    {
      ...companySlugParam,
      date: z.string().describe("Date (yyyy-MM-dd)"),
      hours: z.number().describe("Number of hours worked"),
      activityId: z.number().int().describe("Activity ID"),
      timeUserId: z.number().int().describe("Time user ID"),
      startTime: z.string().optional().describe("Start time (HH:mm)"),
      description: z.string().optional().describe("Work description (visible on invoices)"),
      internalNote: z.string().optional().describe("Internal note (not on invoices)"),
      projectId: z.number().int().optional().describe("Project ID"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/timeEntries`,
        body
      );
      const text = location
        ? `Time entry created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_time_entry",
    "Update a time entry",
    {
      ...companySlugParam,
      timeEntryId: z.number().int().describe("Time entry ID"),
      date: z.string().describe("Date (yyyy-MM-dd)"),
      hours: z.number().describe("Number of hours worked"),
      activityId: z.number().int().describe("Activity ID"),
      timeUserId: z.number().int().describe("Time user ID"),
      startTime: z.string().optional().describe("Start time (HH:mm)"),
      description: z.string().optional().describe("Work description"),
      internalNote: z.string().optional().describe("Internal note"),
      projectId: z.number().int().optional().describe("Project ID"),
    },
    async ({ companySlug, timeEntryId, ...body }) => {
      const { data } = await client.put(
        `/companies/${companySlug}/timeEntries/${timeEntryId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_delete_time_entry",
    "Delete a time entry",
    {
      ...companySlugParam,
      timeEntryId: z.number().int().describe("Time entry ID"),
    },
    async ({ companySlug, timeEntryId }) => {
      await client.delete(`/companies/${companySlug}/timeEntries/${timeEntryId}`);
      return { content: [{ type: "text", text: "Time entry deleted." }] };
    }
  );

  server.tool(
    "fiken_list_activities",
    "List activities for time tracking",
    {
      ...companySlugParam,
      ...paginationParams,
      name: z.string().optional().describe("Filter by activity name"),
      archived: z.boolean().optional().describe("Filter by archived status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/activities`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_activity",
    "Get a specific activity",
    {
      ...companySlugParam,
      activityId: z.number().int().describe("Activity ID"),
    },
    async ({ companySlug, activityId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/activities/${activityId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_activity",
    "Create a new activity for time tracking",
    {
      ...companySlugParam,
      name: z.string().describe("Activity name (must be unique)"),
      hourlyRate: z.number().int().optional().describe("Default hourly rate in cents (125000 = 1250.00)"),
      productId: z.number().int().optional().describe("Product ID for invoicing"),
      billable: z.boolean().optional().describe("Whether billable by default"),
      description: z.string().optional().describe("Activity description"),
      projectId: z.number().int().optional().describe("Associated project ID"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/activities`,
        body
      );
      const text = location
        ? `Activity created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_list_time_users",
    "List time users (people who can log time)",
    {
      ...companySlugParam,
      ...paginationParams,
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/timeUsers`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_create_invoice_draft_from_time_entries",
    "Create an invoice draft from uninvoiced time entries",
    {
      ...companySlugParam,
      customerId: z.number().int().describe("Customer contact ID"),
      daysUntilDueDate: z.number().int().describe("Days until due date"),
      projectId: z.number().int().optional().describe("Filter by project ID"),
      activityId: z.number().int().optional().describe("Filter by activity ID"),
      timeUserId: z.number().int().optional().describe("Filter by time user ID"),
      dateGe: z.string().optional().describe("Date >= (yyyy-MM-dd)"),
      dateLe: z.string().optional().describe("Date <= (yyyy-MM-dd)"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/timeEntries/createInvoiceDraft`,
        body
      );
      const text = location
        ? `Invoice draft created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
