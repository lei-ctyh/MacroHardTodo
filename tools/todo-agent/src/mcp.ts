/**
 * `todo-mcp` — MCP server for the headless WebDAV todo backend.
 *
 * Two transports share the same tool layer (`./mcp-tools`):
 *
 * - stdio (default): used by Claude Code and other local MCP clients.
 * - Streamable HTTP (`--http`): binds loopback and requires a static bearer
 *   token from `TODO_MCP_TOKEN`. TLS is the deployer's responsibility; run the
 *   server behind a reverse proxy or VPN for remote agents.
 *
 * The server always starts, even when WebDAV is not configured. In that case
 * every tool returns `isError: true` with `CONFIG_MISSING` and the remediation
 * text, and no network call is attempted.
 */
import { timingSafeEqual } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { SyncTransport } from "@macrohard-todo/core";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { BridgeError, isBridgeError } from "./errors";
import { createToolSpecs, type McpDeps } from "./mcp-tools";

export type { McpDeps } from "./mcp-tools";

const SERVER_INFO = { name: "todo-mcp", version: "0.1.0" } as const;
const DEFAULT_HTTP_PORT = 8787;
const MAX_BODY_BYTES = 1_000_000;

export const HELP_TEXT = `todo-mcp — MCP server for MacroHard Todo over WebDAV.

Usage: todo-mcp [--http] [--help]

Modes:
  (default)   Speak MCP over stdio (Claude Code and other local clients).
  --http      Serve Streamable HTTP on 127.0.0.1.

Environment:
  TODO_WEBDAV_URL         Folder or data.json URL (required for tools)
  TODO_WEBDAV_USER        WebDAV username (required for tools)
  TODO_WEBDAV_PASSWORD    WebDAV app password (required for tools)
  TODO_AGENT_ID           Optional attribution, defaults to agent:unknown
  TODO_MCP_TOKEN          Required in --http mode; sent as Authorization: Bearer
  TODO_HTTP_PORT          HTTP port, defaults to ${DEFAULT_HTTP_PORT}

The server starts without WebDAV configuration: every tool then returns
CONFIG_MISSING with setup instructions instead of touching the network.

HTTP mode is loopback-only and has no TLS. Put it behind a reverse proxy or VPN
for remote agents. Stop it with Ctrl+C.
`;

export type OutputSink = (text: string) => void;

export interface RunMcpDeps extends McpDeps {
  stdout?: OutputSink;
  stderr?: OutputSink;
}

export interface HttpServerOptions extends McpDeps {
  /** Bearer token. Defaults to `TODO_MCP_TOKEN`. */
  token?: string;
  /** Listening port. Defaults to `TODO_HTTP_PORT` or 8787. 0 picks a free port. */
  port?: number;
  /** Bind address. Defaults to 127.0.0.1. */
  host?: string;
}

export interface RunningHttpServer {
  server: Server;
  /** Actual bound port (useful when `port: 0` was requested). */
  port: number;
  close(): Promise<void>;
}

function emit(sink: OutputSink, text: string): void {
  sink(text.endsWith("\n") ? text : `${text}\n`);
}

/**
 * Constant-time bearer-token check. Empty tokens never match.
 */
export function isAuthorized(
  authorization: string | undefined,
  token: string,
): boolean {
  if (!token) return false;
  if (typeof authorization !== "string") return false;
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  if (!match) return false;
  const provided = Buffer.from(match[1], "utf8");
  const expected = Buffer.from(token, "utf8");
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_HTTP_PORT;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new BridgeError(
      "INVALID_INPUT",
      "TODO_HTTP_PORT must be an integer between 0 and 65535.",
    );
  }
  return port;
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  headers: Record<string, string> = {},
): void {
  res.writeHead(status, {
    "Content-Type": "application/json",
    ...headers,
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8").trim();
      if (!text) {
        resolve(undefined);
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
    req.on("error", (error) => reject(error));
  });
}

/**
 * Create an MCP server with every todo tool registered. A new instance is used
 * per HTTP request in stateless mode, matching the SDK's recommended pattern.
 */
export function createTodoMcpServer(deps: McpDeps = {}): McpServer {
  const server = new McpServer(SERVER_INFO, { capabilities: { tools: {} } });
  for (const spec of createToolSpecs(deps)) {
    server.registerTool(
      spec.name,
      { description: spec.description, inputSchema: spec.schema },
      async (args) => spec.handler(args),
    );
  }
  return server;
}

async function handleHttpRequest(
  req: IncomingMessage,
  res: ServerResponse,
  token: string,
  deps: McpDeps,
): Promise<void> {
  // Reject unauthenticated requests before any MCP handling or backend access.
  if (!isAuthorized(req.headers.authorization, token)) {
    sendJson(
      res,
      401,
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Missing or invalid Authorization bearer token.",
        },
      },
      { "WWW-Authenticate": 'Bearer realm="todo-mcp"' },
    );
    return;
  }

  if (req.method !== "POST") {
    sendJson(
      res,
      405,
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: "The stateless MCP HTTP transport only supports POST.",
        },
      },
      { Allow: "POST" },
    );
    return;
  }

  let parsedBody: unknown;
  try {
    parsedBody = await readJsonBody(req);
  } catch {
    sendJson(res, 400, {
      ok: false,
      error: {
        code: "INVALID_INPUT",
        message: "Request body must be valid JSON.",
      },
    });
    return;
  }

  const server = createTodoMcpServer(deps);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, parsedBody);
  } catch {
    if (!res.headersSent) {
      sendJson(res, 500, {
        ok: false,
        error: {
          code: "INTERNAL",
          message: "The MCP HTTP transport failed to handle the request.",
        },
      });
    } else {
      res.end();
    }
    void transport.close();
    void server.close();
  }
}

/**
 * Start the authenticated Streamable HTTP transport on loopback.
 *
 * Throws `BridgeError("INVALID_INPUT")` when `TODO_MCP_TOKEN` is missing or the
 * port is invalid, so the caller can fail fast before accepting requests.
 */
export async function startHttpServer(
  options: HttpServerOptions = {},
): Promise<RunningHttpServer> {
  const env = options.env ?? process.env;
  const token = options.token ?? env.TODO_MCP_TOKEN ?? "";
  if (!token.trim()) {
    throw new BridgeError(
      "INVALID_INPUT",
      "HTTP MCP transport requires TODO_MCP_TOKEN to be set to a non-empty bearer token.",
    );
  }
  const host = options.host ?? "127.0.0.1";
  const port = options.port ?? parsePort(env.TODO_HTTP_PORT);
  const deps: McpDeps = { env, transport: options.transport };

  const server = createServer((req, res) => {
    void handleHttpRequest(req, res, token, deps);
  });

  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error): void => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = (): void => {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, host);
  });

  const address = server.address();
  const actualPort =
    typeof address === "object" && address !== null ? address.port : port;

  return {
    server,
    port: actualPort,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
        // Destroy keep-alive sockets so shutdown (and tests) do not hang.
        server.closeIdleConnections();
        server.closeAllConnections();
      }),
  };
}

const ALLOWED_ARGS = new Set(["--http", "--help", "-h"]);

/**
 * Run the MCP server. Returns a process exit code for the executable entry; the
 * stdio/http servers keep the process alive after this resolves.
 */
export async function runMcpServer(
  argv: string[],
  deps: RunMcpDeps = {},
): Promise<number> {
  const stdout = deps.stdout ?? ((text) => process.stdout.write(text));
  const stderr = deps.stderr ?? ((text) => process.stderr.write(text));

  const unknown = argv.filter((arg) => !ALLOWED_ARGS.has(arg));
  if (unknown.length > 0) {
    emit(stderr, `Unknown option "${unknown[0]}". Run todo-mcp --help for usage.`);
    return 2;
  }

  if (argv.includes("--help") || argv.includes("-h")) {
    emit(stdout, HELP_TEXT);
    return 0;
  }

  const useHttp = argv.includes("--http");
  if (!useHttp) {
    const server = createTodoMcpServer(deps);
    await server.connect(new StdioServerTransport());
    return 0;
  }

  try {
    const running = await startHttpServer(deps);
    emit(
      stdout,
      `todo-mcp HTTP transport listening on http://127.0.0.1:${running.port}. Send Authorization: Bearer $TODO_MCP_TOKEN. Stop with Ctrl+C.`,
    );
    const shutdown = (): void => {
      void running.close().finally(() => process.exit(0));
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
    return 0;
  } catch (error) {
    const message = isBridgeError(error)
      ? error.message
      : error instanceof Error
        ? error.message
        : String(error);
    emit(stderr, message);
    return isBridgeError(error) ? error.exitCode : 1;
  }
}
