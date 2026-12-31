import assert from 'node:assert/strict';
import { inspectSource } from './check-diagnostics.mjs';
import { evaluate, matrix } from './diagnostic-reporter.mjs';

const cases = [...new Set(Object.values(matrix).flat())].map(id => ({name:`[D-${id}] test`, state:'passed'}));
assert.deepEqual(evaluate(cases).issues, []);
for (const invalid of [cases.slice(1), [...cases, cases[0]],
  [...cases, {name:'[D-UNKNOWN-01] unregistered', state:'passed'}],
  ...['skipped','failed','pending'].map(state => [{...cases[0], state}, ...cases.slice(1)])]) {
  assert.ok(evaluate(invalid).issues.length);
}
for (const code of ['console.log(value)', 'try { await saveDb(db); } catch { /* ignore */ }',
  'saveDb(db).catch(\n () => {}\n)', 'log.info(`Task ${task.title}`)', 'log.warn(err.message)']) {
  assert.equal(inspectSource('example.ts', code).length, 1, code);
}
assert.deepEqual(inspectSource('example.ts', 'log.warn("Save failed", { error })'), []);
