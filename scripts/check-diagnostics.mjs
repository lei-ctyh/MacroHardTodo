import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// Parse syntax so multiline calls, whitespace and comments do not hide empty handlers.
export function inspectSource(path, text) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const problems = [];
  function report(node, reason) {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
    problems.push(`${path}:${line + 1} ${reason}`);
  }
  function fixedMessage(arg) {
    if (ts.isStringLiteralLike(arg)) return true;
    if (ts.isConditionalExpression(arg)) return fixedMessage(arg.whenTrue) && fixedMessage(arg.whenFalse);
    return ts.isIdentifier(arg) && arg.getFullText(file).includes('/* fixed-events */');
  }
  function visit(node) {
    let block;
    if (ts.isCatchClause(node)) block = node.block;
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const { expression: owner, name } = node.expression;
      if (ts.isIdentifier(owner) && owner.text === 'console') report(node, 'Use the platform logger');
      if (name.text === 'catch') block = node.arguments[0]?.body;
      if (['info','warn','error','debug'].includes(name.text) &&
          (ts.isIdentifier(owner) && /(?:Log|^log|^logger)$/.test(owner.text) ||
           ts.isCallExpression(owner) && owner.expression.getText(file) === 'createLogger') &&
          node.arguments[0] && !fixedMessage(node.arguments[0])) {
        report(node, 'Use a static event message and approved metadata');
      }
    }
    if (block && ts.isBlock(block) && !block.statements.length) {
      const body = block.getText(file);
      const handler = ts.isCatchClause(node) ? node.parent.tryBlock : node;
      const critical = /(?:saveDb|backup|persist|webdav|writeAsString|kvSet|importData|exportData)/i.test(handler.getText(file));
      const optionalUI = /\b(?:Haptics\.|Linking\.open|openUrl\()/.test(node.getText(file));
      if (critical || (!optionalUI && !/\/[/\*]/.test(body))) report(node, 'Silent catch without a diagnostic or documented fallback');
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return problems;
}

function scan(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(item => {
    const path = `${dir}/${item.name}`;
    if (item.isDirectory()) return scan(path);
    return /\.[jt]sx?$/.test(path) ? inspectSource(path, readFileSync(path, 'utf8')) : [];
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const issues = ['packages/core/src','apps/desktop/src','apps/mobile/src','apps/mobile/app','apps/agent-bridge/src'].flatMap(scan);
  for (const issue of issues) console.error(issue);
  if (issues.length) process.exitCode = 1;
}
