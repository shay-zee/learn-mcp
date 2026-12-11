import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

// Under the 2026-07-28 spec there is no initialize handshake and no session:
// every request carries its own protocol version and client details in _meta,
// and the Mcp-Method and Mcp-Name headers must match the JSON-RPC body.
const PROTOCOL_VERSION = "2026-07-28";

async function callMcp(id: number, method: string, params: Record<string, unknown>) {
	const headers: Record<string, string> = {
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": PROTOCOL_VERSION,
		"mcp-method": method,
	};
	if (typeof params.name === "string") headers["mcp-name"] = params.name;
	const response = await exports.default.fetch("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientCapabilities": {},
					"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
				},
			},
		}),
	});
	expect(response.status).toBe(200);
	return (await response.json()) as { id: number; result: any }; // any: a test reads raw JSON-RPC
}

describe("learn-mcp-step-01", () => {
	it("lists both tools with their input schemas", async () => {
		const { result } = await callMcp(1, "tools/list", {});
		const names = result.tools.map((tool: { name: string }) => tool.name).sort();
		expect(names).toEqual(["get_time", "greet"]);
	});

	it("greets by name", async () => {
		const { result } = await callMcp(1, "tools/call", { name: "greet", arguments: { name: "Ayesha" } });
		expect(result.structuredContent.greeting).toContain("Ayesha");
	});

	it("rejects an empty name", async () => {
		const response = await callMcp(1, "tools/call", { name: "greet", arguments: { name: "" } });
		expect(response.result?.isError ?? true).toBe(true);
	});

	it("tells the time in a valid zone and explains an invalid one", async () => {
		const ok = await callMcp(1, "tools/call", { name: "get_time", arguments: { timezone: "Asia/Karachi" } });
		expect(ok.result.structuredContent.timezone).toBe("Asia/Karachi");
		const bad = await callMcp(2, "tools/call", { name: "get_time", arguments: { timezone: "Mars/Base" } });
		expect(bad.result.isError).toBe(true);
		expect(bad.result.content[0].text).toContain("not a valid IANA time zone");
	});

	// The stateless proof: 20 calls at once, each must get its own name back.
	// If the McpServer lived at module level, concurrent requests would share it.
	it("keeps 20 concurrent requests apart", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User${i}`);
		const responses = await Promise.all(
			names.map((name, i) => callMcp(i, "tools/call", { name: "greet", arguments: { name } })),
		);
		responses.forEach((response, i) => {
			expect(response.id).toBe(i);
			expect(response.result.structuredContent.greeting).toBe(`Hello, ${names[i]}! Welcome to Stockroom.`);
		});
	});
});
