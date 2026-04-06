import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { FikenApiClient } from "../api-client.js";
import { formatResponse, paginationParams, companySlugParam, sortByParam } from "../formatting.js";

export function register(server: McpServer, client: FikenApiClient) {
  server.tool("fiken_get_user", "Get the currently authenticated user", {}, async () => {
    const { data } = await client.get("/user");
    return { content: [{ type: "text", text: formatResponse(data) }] };
  });

  server.tool(
    "fiken_list_companies",
    "List all companies accessible to the authenticated user",
    {
      ...paginationParams,
      ...sortByParam,
    },
    async (params) => {
      const { data, pagination } = await client.get("/companies", params);
      return { content: [{ type: "text", text: formatResponse(data, pagination) }] };
    }
  );

  server.tool(
    "fiken_get_company",
    "Get details for a specific company",
    { ...companySlugParam },
    async ({ companySlug }) => {
      const { data } = await client.get(`/companies/${companySlug}`);
      return { content: [{ type: "text", text: formatResponse(data) }] };
    }
  );
}
