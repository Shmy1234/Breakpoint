import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Script } from 'node:vm';

const normalize = value => value.replace(/\r\n/g, '\n');
const inline = (html, tag) => html.split('<' + tag + '>')[1]?.split('</' + tag + '>')[0];

export function reportScript(html) {
  const source = inline(html, 'script');
  assert.ok(source?.trim(), 'Report has no interactive script');
  new Script(source, { filename: 'report-inline.js' });
  return source;
}

export function embeddedScript(interactions, replay) {
  const [, before, , after] = interactions.split('\u0060');
  return before + replay.split('\u0060')[1] + after;
}

export function checkSourceParity(html, sources) {
  assert.doesNotMatch(html, /ZgotmplZ|__STYLES__|__SCRIPT__|\{\{/);
  for (const [tag, source] of Object.entries(sources)) {
    assert.ok(inline(html, tag), 'Report has no inline ' + tag);
    assert.equal(normalize(inline(html, tag)), normalize(source), 'Report ' + tag + ' differs from its Go source');
  }
}

function element(html, tag, attributes) {
  const tags = html.match(new RegExp('<' + tag + '(?=\\s|>)[^>]*>', 'g')) ?? [];
  assert.ok(tags.some(candidate => attributes.every(value => candidate.includes(' ' + value))), 'Missing ' + tag + ' with ' + attributes.join(', '));
}

export function checkStructure(html) {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), entry => entry[1]);
  assert.equal(ids.length, new Set(ids).size, 'Report contains duplicate IDs');
  for (const [, targets] of html.matchAll(/\s(?:for|aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) {
    for (const target of targets.split(/\s+/)) assert.ok(ids.includes(target), 'Missing reference target ' + target);
  }
  for (const [, id] of html.matchAll(/\shref="#([^"]+)"/g)) assert.ok(ids.includes(id), 'Missing section ' + id);
  assert.doesNotMatch(html, /\stabindex="[1-9]\d*"/, 'Report should follow document tab order');
  element(html, 'html', ['lang="en"', 'data-theme="dark"']);
  element(html, 'a', ['class="skip"', 'href="#overview"']);
  element(html, 'main', ['id="overview"', 'tabindex="-1"']);
  element(html, 'nav', ['aria-label="Report sections"']);
  element(html, 'button', ['id="theme"', 'type="button"', 'aria-label="Switch to light theme"']);
  if (ids.includes('replay-title')) {
    element(html, 'label', ['for="replay-seek"']);
    element(html, 'input', ['id="replay-seek"', 'type="range"']);
    element(html, 'p', ['id="replay-status"', 'role="status"']);
  }
  if (ids.includes('graph-svg-title')) {
    element(html, 'label', ['for="service"']);
    element(html, 'select', ['id="service"', 'aria-controls="dependency-diagram dependency-table"']);
    element(html, 'svg', ['role="img"', 'aria-labelledby="graph-svg-title graph-svg-desc"']);
    element(html, 'div', ['tabindex="0"', 'role="region"', 'aria-label="Scrollable dependency diagram"']);
    assert.match(html, /<summary>Read dependencies as a table<\/summary>/);
  }
  if (ids.includes('experiments')) {
    element(html, 'label', ['for="search"']);
    element(html, 'label', ['for="fault-kind"']);
    element(html, 'label', ['for="violations-only"']);
    element(html, 'input', ['id="search"', 'type="search"', 'aria-controls="experiment-region"']);
    element(html, 'select', ['id="fault-kind"', 'aria-controls="experiment-region"']);
    element(html, 'input', ['id="violations-only"', 'type="checkbox"']);
    element(html, 'div', ['id="experiment-region"', 'tabindex="0"', 'role="region"']);
    element(html, 'button', ['id="reset-filter"', 'type="button"']);
    element(html, 'p', ['id="filter-status"', 'role="status"', 'aria-atomic="true"']);
    assert.match(html, /<table id="experiments"><caption>[^<]+<\/caption><thead><tr><th scope="col">/);
  }
  for (const [, target] of html.matchAll(/\sdata-copy="(repro-\d+)"/g)) {
    const status = 'copy-status-' + target.slice('repro-'.length);
    element(html, 'code', ['id="' + target + '"', 'tabindex="0"']);
    element(html, 'button', ['data-copy="' + target + '"', 'type="button"', 'aria-describedby="' + status + '"']);
    element(html, 'p', ['id="' + status + '"', 'role="status"', 'aria-atomic="true"']);
  }
}

export const metricHeader = '| Strategy | Runs with failure (simulated) | Mean experiments to first (simulated) | Mean distinct invariants/run (simulated) |';

export function checkReadmeMetrics(readme, evidence) {
  assert.equal(evidence.kind, 'simulated', 'Demo evidence must be labeled simulated');
  const lines = normalize(readme).split('\n');
  const header = lines.indexOf(metricHeader);
  assert.ok(header >= 0, 'README is missing the simulated comparison table');
  const rows = lines.slice(header + 2).filter((line, index, rest) => line.startsWith('|') && rest.slice(0, index).every(previous => previous.startsWith('|')));
  const stats = evidence.comparison;
  assert.ok(stats.length > 0, 'Demo evidence has no comparisons');
  const expected = stats.map(entry => '| ' + [
    entry.Strategy, entry.Found + '/' + entry.Seeds, entry.MeanToFirst.toFixed(2), entry.MeanDistinct.toFixed(2),
  ].join(' | ') + ' |');
  assert.deepEqual(rows, expected, 'README comparison metrics differ from demo evidence');

  const { Config, Budget, Experiments } = evidence.campaign.Search;
  const protocol = 'Default discovery uses seed ' + Config.Seed + ', ' + Config.OrderCount + ' orders and runs ' + Experiments.length + ' of the ' + Budget + ' budgeted experiments.';
  const baseline = 'Baselines use seeds 1 through ' + stats[0].Seeds + ', ' + Config.OrderCount + ' orders per seed and ' + evidence.comparisonBudget + ' experiments per strategy per seed.';
  assert.ok(readme.includes(protocol), 'README discovery protocol differs from demo evidence');
  assert.ok(readme.includes(baseline), 'README baseline protocol differs from demo evidence');
  const cases = evidence.campaign.Failures;
  const reductions = cases.map(entry => [entry.Original.Orders.length, entry.Minimal.Orders.length, entry.Minimal.Faults.length]);
  assert.ok(reductions.length > 0, 'Demo evidence has no minimized cases');
  for (const reduction of reductions) assert.deepEqual(reduction, reductions[0], 'README summarizes a workload reduction shared by every case');
  const [original, orders, faults] = reductions[0];
  const summary = 'All ' + cases.length + ' discovered cases reduce from ' + original + ' orders to ' + orders + ' order and ' + faults + ' fault **in simulation**.';
  assert.ok(readme.includes(summary), 'README minimized case summary differs from demo evidence');
  const misses = stats.filter(entry => entry.Found !== entry.Seeds).map(entry => entry.Strategy + ' strategy missed in ' + (entry.Seeds - entry.Found) + ' run.');
  assert.ok(misses.every(message => readme.includes(message)), 'README missed runs differ from demo evidence');
}

const luminance = hex => {
  assert.ok(hex, 'Missing contrast color');
  const normalized = hex.length === 4 ? Array.from(hex.slice(1), digit => digit + digit).join('') : hex.slice(1);
  const channels = normalized.match(/../g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

const pairs = [
  ['text', 'panel', 4.5], ['muted', 'panel', 4.5], ['accent', 'panel', 4.5], ['warning', 'panel', 4.5],
  ['text', 'bg', 4.5], ['muted', 'bg', 4.5], ['accent', 'bg', 4.5], ['warning', 'bg', 4.5],
  ['text', 'raised', 4.5], ['muted', 'raised', 4.5],
  ['text', 'inset', 4.5], ['muted', 'inset', 4.5],
  ['text', 'warning-bg', 4.5],
  ['danger', 'danger-bg', 4.5], ['success', 'success-bg', 4.5],
];

const interactivePairs = [
  ['accent-ink', 'accent', 4.5], ['text', 'selection', 4.5], ['accent', 'selection', 4.5],
  ['control', 'panel', 3], ['control', 'bg', 3], ['control', 'raised', 3], ['accent', 'raised', 3],
];

export function checkContrast(html) {
  const themes = [
    ['dark', /:root\{([^}]+)\}/, [...pairs, ...interactivePairs]],
    ['light', /:root\[data-theme="light"\]\{([^}]+)\}/, [...pairs, ...interactivePairs]],
    ['print', /@media print\{:root,:root\[data-theme="light"\]\{([^}]+)\}/, pairs],
  ];
  return themes.flatMap(([theme, pattern, comparisons]) => {
    const block = inline(html, 'style')?.match(pattern)?.[1];
    assert.ok(block, 'Missing theme ' + theme);
    const colors = Object.fromEntries(Array.from(block.matchAll(/--([\w-]+):(#[\da-fA-F]{6}|#[\da-fA-F]{3})(?:;|$)/g), match => [match[1], match[2]]));
    return comparisons.map(([foreground, background, minimum]) => {
      const [a, b] = [foreground, background].map(name => luminance(colors[name]));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= minimum, theme + ' ' + foreground + '/' + background + ' has contrast ' + ratio.toFixed(2) + ' below ' + minimum);
      return { theme, foreground, background, ratio, minimum, passes: true };
    });
  });
}

async function main(reportPath) {
  const [html, styles, interactions, replay, readme, evidence] = await Promise.all([
    reportPath, 'internal/report/styles.go', 'internal/report/interactions.go', 'internal/report/replay_script.go', 'README.md', 'demo/evidence.json',
  ].map(path => readFile(path, 'utf8')));
  reportScript(html);
  checkSourceParity(html, { style: styles.split('\u0060')[1], script: embeddedScript(interactions, replay) });
  checkStructure(html);
  checkReadmeMetrics(readme, JSON.parse(evidence));
  const colors = checkContrast(html);
  const result = {
    kind: 'modeled',
    report: reportPath,
    scope: 'Declared color contrast and static HTML checks.',
    scriptSyntax: 'pass',
    sourceParity: 'pass',
    accessibilityStructure: 'pass',
    readmeMetricParity: 'pass',
    colors,
  };
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/report-check.json', JSON.stringify(result, null, 2) + '\n');
  console.log('Static report check passed for ' + reportPath + '. Script syntax, source parity, accessibility structure, README metrics and ' + colors.length + ' declared color pairs.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv[2] || 'demo/index.html');
}
