/**
 * Executable entry point for the `todo-mcp` bin.
 *
 * Bundled by `scripts/build.mjs` into `dist/mcp.js`; importing `mcp.ts` from
 * tests does not trigger this code.
 */
import { initBridgeLogger } from "./logger";
import { runMcpServer } from "./mcp";

async function main(): Promise<void> {
  initBridgeLogger();
  process.exitCode = await runMcpServer(process.argv.slice(2));
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
