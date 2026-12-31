// IDs are stable across translations and test renames. A scenario is counted only
// if its actual Vitest result was passed, never by searching the test source.
export const matrix = {
  business: ['STORE-01','STORE-02','STORE-03','STORE-08','SYNC-01','MOBILE-04'],
  exception: ['FLOW-02','FLOW-03','SYNC-02','SYNC-03','SYNC-04','STORE-05','STORE-06','STORE-07','STORE-09',
    'MOBILE-01','MOBILE-02','MOBILE-03','FILES-02','FILES-03','FILES-04','DESKTOP-02'],
  workflow: ['FLOW-01','STORE-04','FILES-01','FILES-03','DESKTOP-01','BRIDGE-01'],
  injection: ['FLOW-02','FLOW-03','SYNC-02','SYNC-03','SYNC-04','STORE-05','STORE-06','STORE-07','STORE-09',
    'MOBILE-01','MOBILE-02','MOBILE-03','FILES-02','FILES-04','DESKTOP-02'],
};

export function evaluate(cases) {
  const expected = new Set(Object.values(matrix).flat());
  const results = new Map();
  const issues = [];
  for (const { name, state } of cases) {
    const id = name.match(/^\[D-([^\]]+)\]/)?.[1];
    if (!id) continue;
    if (!expected.has(id)) issues.push(`Unregistered D-${id}`);
    if (results.has(id)) issues.push(`Duplicate D-${id}`);
    results.set(id, state);
  }
  for (const id of expected) {
    if (results.get(id) !== 'passed') issues.push(`D-${id}: ${results.get(id) ?? 'missing'}`);
  }
  const summary = Object.entries(matrix).map(([group, ids]) => {
    const passed = ids.filter(id => results.get(id) === 'passed').length;
    return `${group} ${passed}/${ids.length}`;
  });
  return { issues, summary };
}

export default class DiagnosticReporter {
  onTestRunEnd(modules) {
    const cases = modules.flatMap(module => Array.from(module.children.allTests(),
      test => ({ name: test.name, state: test.result().state })));
    const { issues, summary } = evaluate(cases);
    console.log(`Diagnostic scenarios | ${summary.join(' | ')}`);
    if (issues.length) throw new Error(`Diagnostic coverage failed\n${issues.join('\n')}`);
  }
}
