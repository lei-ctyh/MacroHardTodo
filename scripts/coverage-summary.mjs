import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const rootDir = resolve(import.meta.dirname, "..");
const summaryPath = resolve(rootDir, "coverage/coverage-summary.json");

if (!existsSync(summaryPath)) {
  console.error(`Coverage summary not found at ${summaryPath}`);
  process.exit(1);
}

const data = JSON.parse(readFileSync(summaryPath, "utf8"));
const total = data.total ?? {};

const fmt = (metric) => {
  if (!metric) return "n/a";
  return `${Number(metric.pct ?? 0).toFixed(1)}% (${metric.covered ?? 0}/${metric.total ?? 0})`;
};

const lines = [
  "## Test Coverage Summary",
  "",
  "| Metric | Coverage |",
  "| --- | --- |",
  `| Lines | ${fmt(total.lines)} |`,
  `| Statements | ${fmt(total.statements)} |`,
  `| Functions | ${fmt(total.functions)} |`,
  `| Branches | ${fmt(total.branches)} |`,
  "",
];

const markdown = lines.join("\n");
console.log(markdown);

const stepSummary = process.env.GITHUB_STEP_SUMMARY;
if (stepSummary) {
  appendFileSync(stepSummary, `${markdown}\n`, "utf8");
}
