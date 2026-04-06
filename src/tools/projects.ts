import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_projects",
    "List projects for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      completed: z.boolean().optional().describe("Filter by completed status"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/projects`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_project",
    "Get a specific project",
    {
      ...companySlugParam,
      projectId: z.number().int().describe("Project ID"),
    },
    async ({ companySlug, projectId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/projects/${projectId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_project",
    "Create a new project",
    {
      ...companySlugParam,
      name: z.string().describe("Project name"),
      number: z.string().describe("Project number"),
      startDate: z.string().describe("Start date (yyyy-MM-dd)"),
      endDate: z.string().optional().describe("End date (yyyy-MM-dd)"),
      description: z.string().optional().describe("Project description"),
      contactId: z.number().int().optional().describe("Associated contact ID"),
      completed: z.boolean().optional().describe("Whether the project is completed"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/projects`,
        body
      );
      const text = location
        ? `Project created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );

  server.tool(
    "fiken_update_project",
    "Update an existing project",
    {
      ...companySlugParam,
      projectId: z.number().int().describe("Project ID"),
      name: z.string().describe("Project name"),
      number: z.string().describe("Project number"),
      startDate: z.string().describe("Start date (yyyy-MM-dd)"),
      endDate: z.string().optional().describe("End date (yyyy-MM-dd)"),
      description: z.string().optional().describe("Project description"),
      contactId: z.number().int().optional().describe("Associated contact ID"),
      completed: z.boolean().optional().describe("Whether the project is completed"),
    },
    async ({ companySlug, projectId, ...body }) => {
      const { data } = await client.put(
        `/companies/${companySlug}/projects/${projectId}`,
        body
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
