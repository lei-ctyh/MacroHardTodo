/**
 * Executable entry point for the `todo` bin.
 *
 * Bundled by `scripts/build.mjs` into `dist/cli.js`; importing `cli.ts` from
 * tests does not trigger this code.
 */
import { runCli } from "./cli";
import { initBridgeLogger } from "./logger";

async function main(): Promise<void> {
  initBridgeLogger();
  process.exitCode = await runCli(process.argv.slice(2));
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
