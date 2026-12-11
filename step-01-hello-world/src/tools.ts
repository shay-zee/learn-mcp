import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// One Zod schema per input and output: it gives the TypeScript type, the runtime
// check and the JSON Schema the model sees, so the three can never disagree.
const greetInput = z.object({
	name: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe("The name of the person to greet, for example \"Ayesha\"."),
});
const greetOutput = z.object({ greeting: z.string() });

const getTimeInput = z.object({
	timezone: z
		.string()
		.max(64)
		.optional()
		.describe(
			'An IANA time zone name such as "Asia/Karachi" or "Europe/London". Leave it out for UTC.',
		),
});
const getTimeOutput = z.object({
	timezone: z.string(),
	iso: z.string().describe("The current instant in ISO 8601, always in UTC."),
	local: z.string().describe("The current date and time in the requested time zone."),
});

export function registerTools(server: McpServer): void {
	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Say hello to a person by name. Use this when the user asks you to greet or welcome someone. It does not tell the time.",
			inputSchema: greetInput,
			outputSchema: greetOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ name }) => {
			const output = { greeting: `Hello, ${name}! Welcome to Stockroom.` };
			return { content: [{ type: "text", text: output.greeting }], structuredContent: output };
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				'Get the current date and time, optionally in a specific IANA time zone (for example "Asia/Karachi"). Use this when the user asks what time or date it is somewhere.',
			inputSchema: getTimeInput,
			outputSchema: getTimeOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let local: string;
			try {
				local = new Intl.DateTimeFormat("en-GB", {
					timeZone: zone,
					dateStyle: "full",
					timeStyle: "long",
				}).format(now);
			} catch {
				// A clear, recoverable error: the model can read it and retry with a valid zone.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${zone}" is not a valid IANA time zone. Try a name like "Asia/Karachi" or "America/New_York".`,
						},
					],
				};
			}
			const output = { timezone: zone, iso: now.toISOString(), local };
			return {
				content: [{ type: "text", text: `It is ${local} in ${zone}.` }],
				structuredContent: output,
			};
		},
	);
}
