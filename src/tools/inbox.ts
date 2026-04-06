import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import {
  formatResponse,
  paginationParams,
  companySlugParam,
  sortByParam,
} from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_inbox",
    "List inbox documents for a company",
    {
      ...companySlugParam,
      ...paginationParams,
      ...sortByParam,
      status: z.boolean().optional().describe("Filter by used status (true=used, false=unused)"),
      name: z.string().optional().describe("Filter by document name"),
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/inbox`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_inbox_document",
    "Get a specific inbox document",
    {
      ...companySlugParam,
      inboxDocumentId: z.number().int().describe("Inbox document ID"),
    },
    async ({ companySlug, inboxDocumentId }) => {
      const { data } = await client.get(
        `/companies/${companySlug}/inbox/${inboxDocumentId}`
      );
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );

  server.tool(
    "fiken_create_inbox_document",
    "Upload a document to the inbox. Note: this endpoint normally accepts multipart/form-data with a file. This tool creates a document entry with metadata only.",
    {
      ...companySlugParam,
      name: z.string().describe("Document name"),
      description: z.string().optional().describe("Document description"),
      filename: z.string().optional().describe("Filename"),
    },
    async ({ companySlug, ...body }) => {
      const { data, location } = await client.post(
        `/companies/${companySlug}/inbox`,
        body
      );
      const text = location
        ? `Inbox document created. Location: ${location}\n\n${formatResponse(data)}`
        : formatResponse(data);
      return { content: [{ type: "text", text }] };
    }
  );
}
