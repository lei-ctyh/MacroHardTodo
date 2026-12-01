import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BridgeError, CONFIG_MISSING_MESSAGE } from "../src/errors";
import {
  isAuthorized,
  startHttpServer,
  type RunningHttpServer,
} from "../src/mcp";
import { parseToolResult, type ToolEnvelope } from "../src/mcp-tools";

const TOKEN = "test-secret-token";

describe("isAuthorized", () => {
  it("accepts the exact bearer token, case-insensitively on the scheme", () => {
    expect(isAuthorized(`Bearer ${TOKEN}`, TOKEN)).toBe(true);
    expect(isAuthorized(`bearer ${TOKEN}`, TOKEN)).toBe(true);
    expect(isAuthorized(`  Bearer   ${TOKEN}  `, TOKEN)).toBe(true);
  });

  it("rejects missing, malformed, wrong and empty tokens", () => {
    expect(isAuthorized(undefined, TOKEN)).toBe(false);
    expect(isAuthorized("", TOKEN)).toBe(false);
    expect(isAuthorized(TOKEN, TOKEN)).toBe(false);
    expect(isAuthorized("Basic abc", TOKEN)).toBe(false);
    expect(isAuthorized("Bearer wrong-token", TOKEN)).toBe(false);
    expect(isAuthorized(`Bearer ${TOKEN}`, "")).toBe(false);
  });
});

describe("HTTP transport", () => {
  let running: RunningHttpServer;

  beforeAll(async () => {
    running = await startHttpServer({
      env: {},
      token: TOKEN,
      host: "127.0.0.1",
      port: 0,
    });
  });

  afterAll(async () => {
    if (running) await running.close();
  });

  function endpoint(): string {
    const address = running.server.address() as AddressInfo;
    return `http://127.0.0.1:${address.port}/mcp`;
  }

  async function post(
    body: unknown,
    authorization?: string,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (authorization !== undefined) headers.Authorization = authorization;
    return fetch(endpoint(), {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  const initialize = {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test-client", version: "1.0.0" },
    },
  };

  it("rejects a request without a bearer token", async () => {
    const response = await post(initialize);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("Bearer");
    const payload = (await response.json()) as {
      error: { code: string };
    };
    expect(payload.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects an incorrect bearer token", async () => {
    const response = await post(initialize, "Bearer wrong-token");
    expect(response.status).toBe(401);
  });

  it("accepts the correct token and handles MCP requests", async () => {
    const response = await post(initialize, `Bearer ${TOKEN}`);
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      result?: { serverInfo?: { name?: string } };
    };
    expect(payload.result?.serverInfo?.name).toBe("todo-mcp");
  });

  it("lists the todo tools over HTTP with strict schemas", async () => {
    const response = await post(
      { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
      `Bearer ${TOKEN}`,
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      result?: {
        tools?: Array<{
          name: string;
          inputSchema?: Record<string, unknown>;
        }>;
      };
    };
    const tools = payload.result?.tools ?? [];
    const names = tools.map((tool) => tool.name);
    expect(names).toContain("todo_list_tasks");
    expect(names).toContain("todo_delete_task");
    expect(names).toHaveLength(13);

    const deleteTool = tools.find((tool) => tool.name === "todo_delete_task");
    expect(deleteTool?.inputSchema).toMatchObject({
      type: "object",
      additionalProperties: false,
    });
    const required = deleteTool?.inputSchema?.required;
    expect(Array.isArray(required) ? required : []).toContain("id");
  });

  it("returns CONFIG_MISSING from a tool call without WebDAV env", async () => {
    const response = await post(
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "todo_list_lists", arguments: {} },
      },
      `Bearer ${TOKEN}`,
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      result?: {
        isError?: boolean;
        content?: Array<{ type: string; text: string }>;
      };
    };
    expect(payload.result?.isError).toBe(true);
    const text = payload.result?.content?.[0]?.text ?? "{}";
    const envelope: ToolEnvelope = parseToolResult({
      content: [{ type: "text", text }],
      isError: true,
    });
    expect(envelope.ok).toBe(false);
    if (envelope.ok) throw new Error("Expected a failure envelope");
    expect(envelope.error.code).toBe("CONFIG_MISSING");
    expect(envelope.error.message).toBe(CONFIG_MISSING_MESSAGE);
  });

  it("rejects non-POST methods", async () => {
    const response = await fetch(endpoint(), {
      method: "GET",
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    expect(response.status).toBe(405);
  });

  it("rejects a malformed JSON body after authentication", async () => {
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: "{not json",
    });
    expect(response.status).toBe(400);
  });
});

describe("startHttpServer configuration", () => {
  it("refuses to start without TODO_MCP_TOKEN", async () => {
    try {
      await startHttpServer({ env: {}, port: 0 });
      throw new Error("Expected startHttpServer to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(BridgeError);
      if (!(error instanceof BridgeError)) throw error;
      expect(error.code).toBe("INVALID_INPUT");
      expect(error.message).toContain("TODO_MCP_TOKEN");
    }
  });

  it("rejects an invalid TODO_HTTP_PORT", async () => {
    try {
      await startHttpServer({ env: { TODO_HTTP_PORT: "not-a-port" }, token: TOKEN });
      throw new Error("Expected startHttpServer to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(BridgeError);
      if (!(error instanceof BridgeError)) throw error;
      expect(error.code).toBe("INVALID_INPUT");
      expect(error.message).toContain("TODO_HTTP_PORT");
    }
  });
});
