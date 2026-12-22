import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { checkContrast, checkReadmeMetrics, checkSourceParity, checkStructure, embeddedScript, reportScript } from './check-report.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [html, sourceStyles, sourceScript, sourceReplay, readme, evidenceText] = await Promise.all([
  'demo/index.html', 'internal/report/styles.go', 'internal/report/interactions.go', 'internal/report/replay_script.go', 'README.md', 'demo/evidence.json',
].map(read));
const evidence = JSON.parse(evidenceText);
const sources = { style: sourceStyles.split('\u0060')[1], script: embeddedScript(sourceScript, sourceReplay) };

test('embedded assets exactly match their Go source', () => {
  checkSourceParity(html, sources);
  assert.throws(() => checkSourceParity(html.replace('Clipboard unavailable', 'Copy unavailable'), sources), /script differs/);
  assert.throws(() => checkSourceParity(html.replace('<style>', '<style> '), sources), /style differs/);
});

test('inline report script parses and syntax errors are rejected', () => {
  assert.ok(reportScript(html));
  assert.throws(() => reportScript('<script>const = 1</script>'), { name: 'SyntaxError' });
});

test('keyboard and accessible names have valid targets', () => {
  checkStructure(html);
  assert.throws(() => checkStructure(html.replace('id="overview"', 'id="overview-broken"')), /Missing section overview/);
  assert.throws(() => checkStructure(html.replace('tabindex="-1"', 'tabindex="1"')), /document tab order/);
  assert.throws(() => checkStructure(html.replace('role="status"', 'role="note"')), /role="status"/);
  assert.throws(() => checkStructure(html.replace('id="copy-status-0"', 'id="missing"')), /Missing reference target/);
});

test('declared screen and print pairs pass and detect a contrast regression', () => {
  const results = checkContrast(html);
  assert.deepEqual(new Set(results.map(entry => entry.theme)), new Set(['dark', 'print']));
  assert.ok(results.every(entry => entry.passes));
  assert.throws(() => checkContrast(html.replace('--text:#e5edf4', '--text:#121b26')), /below 4.5/);
});

test('README metrics, protocol and reductions agree with simulated evidence', () => {
  checkReadmeMetrics(readme, evidence);
  const [entry] = evidence.comparison;
  const count = entry.Found + '/' + entry.Seeds;
  const prefix = '| ' + entry.Strategy + ' | ';
  const changed = readme.replace(prefix + count + ' |', prefix + '0/' + entry.Seeds + ' |');
  assert.notEqual(changed, readme);
  assert.throws(() => checkReadmeMetrics(changed, evidence), /comparison metrics/);
  assert.throws(() => checkReadmeMetrics(readme, { ...evidence, kind: 'measured' }), /labeled simulated/);
  assert.throws(() => checkReadmeMetrics(readme.replace('budgeted experiments', 'experiments'), evidence), /discovery protocol/);
  assert.throws(() => checkReadmeMetrics(readme.replace('fault **in simulation**', 'faults'), evidence), /minimized case/);
});
