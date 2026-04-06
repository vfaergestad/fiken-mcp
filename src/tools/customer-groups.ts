import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool(
    "fiken_list_customer_groups",
    "List customer groups for a company",
    {
      ...companySlugParam,
      ...paginationParams,
    },
    async ({ companySlug, ...params }) => {
      const { data, pagination } = await client.get(
        `/companies/${companySlug}/groups`,
        params
      );
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );
}
