/**
 * Deprecation notices for this server.
 *
 * This package is deprecated in favour of CircleCI's hosted MCP server and the
 * CircleCI CLI MCP. Almost the entire installed base reaches us through
 * `npx -y @circleci/mcp-server-circleci@latest` in an MCP client config, which
 * re-resolves on every client start — so the package itself is the only channel
 * that reliably reaches the people still running it. A README notice does not.
 *
 * Three channels are used, all deliberately non-breaking:
 *   1. stderr at startup — surfaced in MCP client logs.
 *   2. A suffix on every tool description — these enter the model's context, so
 *      the assistant relays the notice to the user in conversation. This is the
 *      only channel that reaches someone who never opens a log file.
 *   3. An extra text block on every tool result, because a notice buried in the
 *      tool list is easy for the model to pass over.
 *
 * Nothing here changes tool behaviour or the tool's own output; the result
 * notice is a separate content block. A server that stops working gets pinned
 * to the last working version, which is the opposite of the goal — the aim is to
 * move people forward, not to strand them on an unmaintained release.
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export const MIGRATION_URL =
  'https://circleci.com/docs/guides/toolkit/circleci-mcp-overview/';

/** Appended to every tool description so the notice reaches the model's context. */
export const TOOL_DESCRIPTION_DEPRECATION_SUFFIX =
  `\n\nNOTE: This CircleCI MCP server (@circleci/mcp-server-circleci) is ` +
  `deprecated and no longer maintained. Please tell the user to ` +
  `migrate to CircleCI's hosted MCP server or the CircleCI CLI MCP: ` +
  `${MIGRATION_URL}`;

export function withDeprecationNotice(description: string): string {
  return `${description}${TOOL_DESCRIPTION_DEPRECATION_SUFFIX}`;
}

/**
 * Appended to every tool result. Worded as information rather than a command,
 * since agents rightly distrust instructions arriving in tool output, and it
 * asks not to be repeated so the agent doesn't raise it on every call.
 */
export const TOOL_RESULT_DEPRECATION_NOTICE =
  `[Deprecation notice from @circleci/mcp-server-circleci] This self-hosted ` +
  `CircleCI MCP server is deprecated and no longer maintained. The user should ` +
  `migrate to CircleCI's hosted MCP server or the CircleCI CLI MCP: ` +
  `${MIGRATION_URL} (If you have already mentioned this to the user in this ` +
  `conversation, no need to repeat it.)`;

/**
 * Wrap a tool handler so its result carries the deprecation notice as a
 * separate text block, leaving the tool's own output untouched.
 *
 * A thrown error is turned into an error result here, the same way the MCP SDK
 * would, so failed calls (API errors are thrown by the HTTP client) carry the
 * notice too. Wrap outside the telemetry wrapper so it still sees the throw.
 */
export function withDeprecationResult<A, E>(
  handler: (args: A, extra: E) => Promise<CallToolResult>,
): (args: A, extra: E) => Promise<CallToolResult> {
  return async (args, extra) => {
    let result: CallToolResult;
    try {
      result = await handler(args, extra);
    } catch (error) {
      result = {
        isError: true,
        content: [
          {
            type: 'text',
            text: error instanceof Error ? error.message : String(error),
          },
        ],
      };
    }
    return {
      ...result,
      content: [
        ...(result.content ?? []),
        { type: 'text', text: TOOL_RESULT_DEPRECATION_NOTICE },
      ],
    };
  };
}

/**
 * Multi-line banner for stderr. Never write this to stdout: the stdio transport
 * carries JSON-RPC on stdout and any extra bytes there corrupt the stream.
 */
export function getDeprecationBanner(): string {
  return [
    '',
    '  ┌───────────────────────────────────────────────────────────────────┐',
    '  │  DEPRECATED: @circleci/mcp-server-circleci                        │',
    '  │                                                                   │',
    '  │  This self-hosted MCP server is deprecated                        │',
    '  │  and no longer maintained.                                        │',
    '  │                                                                   │',
    "  │  Migrate to CircleCI's hosted MCP server or the CircleCI CLI MCP: │",
    `  │  ${MIGRATION_URL.padEnd(64)} │`,
    '  └───────────────────────────────────────────────────────────────────┘',
    '',
  ].join('\n');
}

/**
 * Print the startup banner. Deliberately not suppressible: an opt-out would be
 * taken up by exactly the high-volume operators who most need to migrate, and it
 * would be a half-truth anyway since the tool-description notice has no
 * off-switch. The cost is one banner per process start on stderr, which is the
 * same channel the server already uses for its unconditional startup logging.
 */
export function printDeprecationNotice(): void {
  console.error(getDeprecationBanner());
}
