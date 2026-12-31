/**
 * Executable entry point for the `todo-mcp` bin.
 *
 * Bundled by `scripts/build.mjs` into `dist/mcp.js`; importing `mcp.ts` from
 * tests does not trigger this code.
 */
import { createBridgeLogger, initBridgeLogger } from "./logger";
import { runMcpServer } from "./mcp";

async function main(): Promise<void> {
  initBridgeLogger();
  process.exitCode = await runMcpServer(process.argv.slice(2));
}

main().catch((error: unknown) => {
  createBridgeLogger("mcp").error("Unhandled bridge failure", { error });
  process.exitCode = 1;
});
