import { createLogger, formatDiagnosticLine } from "@macrohard-todo/core";

interface ExitHistoryBridge {
  recentAbnormalExits?: () => Promise<{
    timestamp: number;
    stage: string;
    pssKb: number;
    rssKb: number;
  }[]>;
}

/** Export on demand only. Android reports the last memory sample, not a peak. */
export async function exitHistoryLines(bridge?: ExitHistoryBridge): Promise<string[]> {
  if (!bridge?.recentAbnormalExits) return [];
  try {
    const exits = await bridge.recentAbnormalExits();
    return exits.slice(0, 5).map(({ timestamp, stage, pssKb, rssKb }) =>
      formatDiagnosticLine({
        timestamp: new Date(timestamp).toISOString(),
        level: "warn",
        scope: "mobile.runtime",
        message: "Android abnormal process exit",
        meta: { stage, pssKb, rssKb },
      }),
    );
  } catch {
    createLogger("mobile.runtime").warn("Android exit history unavailable");
    return [];
  }
}
