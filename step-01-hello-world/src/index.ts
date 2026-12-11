import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { registerTools } from "./tools.ts";

// The handler is created once, when the Worker starts. It holds no request data.
// For every request it calls the factory below, which builds a brand-new McpServer,
// so two users calling at the same moment never share a server or its state.
const mcpHandler = createMcpHandler(
	() => {
		const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });
		registerTools(server);
		return server;
	},
	{ route: "/mcp" },
);

export default {
	fetch(request, env, ctx): Promise<Response> | Response {
		const url = new URL(request.url);
		if (url.pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("learn-mcp-step-01: the MCP endpoint is at /mcp\n", { status: 404 });
	},
} satisfies ExportedHandler;
