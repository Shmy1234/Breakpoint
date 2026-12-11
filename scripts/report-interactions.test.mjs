import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { reportScript } from './check-report.mjs';

const html = await readFile(new URL('../demo/index.html', import.meta.url), 'utf8');
const script = reportScript(html);

function control() {
  const listeners = new Map();
  const attributes = new Map();
  return {
    hidden: false,
    checked: false,
    value: '',
    textContent: '',
    dataset: {},
    focused: false,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: name => attributes.get(name),
    removeAttribute: name => attributes.delete(name),
    addEventListener: (name, listener) => listeners.set(name, listener),
    fire: (name, event = {}) => listeners.get(name)(event),
    focus() { this.focused = true; },
  };
}

function experiment(fault, invariant) {
  return {
    hidden: false,
    cells: [null, { textContent: fault }, null, { textContent: invariant }],
    dataset: { violated: String(Boolean(invariant)) },
  };
}

function start({ query = '', clipboard, empty = false, lightSystem = false } = {}) {
  const ids = ['interactive-error', 'theme', 'search', 'violations-only', 'reset-filter',
    'experiment-region', 'filter-empty', 'filter-status', 'repro-0', 'copy-status-0'];
  const controls = Object.fromEntries(ids.map(id => [id, control()]));
  if (empty) delete controls.search;
  const rows = [
    experiment('orders>payments:latency', 'no-double-charge'),
    experiment('orders>payments:error', ''),
    experiment('orders>shipping:latency', 'paid-orders-ship'),
    experiment('orders>inventory:crash', ''),
  ];
  controls['repro-0'].textContent = '  go run ./cmd/breakpoint replay  ';
  const copy = control();
  copy.dataset.copy = 'repro-0';
  copy.setAttribute('aria-describedby', 'copy-status-0');
  const copySelected = { node: null };
  const location = new URL('file:' + '/'.repeat(3) + 'demo/index.html' + query + '#campaign');
  const main = control();
  const changes = [];
  const root = { dataset: {}, classList: new Set() };
  const document = {
    getElementById: id => controls[id],
    querySelector: () => main,
    querySelectorAll: selector => selector === '[data-copy]' ? [copy] : rows,
    documentElement: root,
    createRange: () => ({ selectNodeContents(node) { copySelected.node = node; } }),
  };
  const systemTheme = control();
  systemTheme.matches = lightSystem;
  const window = {
    getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
    matchMedia: () => systemTheme,
  };
  const history = {
    replaceState(state, title, url) {
      changes.push(url);
      location.search = new URL(url, location).search;
    },
  };
  runInNewContext(script, { document, window, history, location, navigator: { clipboard }, URLSearchParams });
  return { controls, copy, copySelected, location, main, root, rows, changes, systemTheme };
}

test('the report follows system appearance until the theme button sets a URL override', () => {
  const { controls, location, root, systemTheme } = start({ lightSystem: true, empty: true });
  assert.equal(root.dataset.theme, 'light');
  assert.equal(location.search, '');
  systemTheme.matches = false;
  systemTheme.fire('change');
  assert.equal(root.dataset.theme, 'dark');
  controls.theme.fire('click');
  systemTheme.fire('change');
  assert.equal(root.dataset.theme, 'light');
  assert.equal(location.search, '?theme=light');
});

test('initial URL restores theme, search terms and violation filtering', () => {
  const { controls, location, main, root, rows, changes } = start({
    query: '?theme=light&q=++LATENCY+payments++&violated=1&keep=yes',
  });
  assert.equal(root.dataset.theme, 'light');
  assert.equal(controls.theme.getAttribute('aria-label'), 'Switch to dark theme');
  assert.equal(controls['violations-only'].checked, true);
  assert.deepEqual(rows.map(row => row.hidden), [false, true, true, true]);
  assert.equal(controls['filter-status'].textContent, '1 of 4 simulated experiments');
  assert.equal(location.searchParams.get('q'), 'LATENCY payments');
  assert.equal(location.searchParams.get('keep'), 'yes');
  assert.match(changes[0], /#campaign$/);
  assert.equal(main.getAttribute('aria-busy'), 'false');
  assert.ok(root.classList.has('enhanced'));
});

test('empty search results hide the scroll region, and clearing restores focus and URL', () => {
  const { controls, location, rows } = start({ query: '?theme=dark&keep=yes' });
  controls.search.value = 'missing fault';
  controls.search.fire('input');
  assert.ok(rows.every(row => row.hidden));
  assert.equal(controls['experiment-region'].hidden, true);
  assert.equal(controls['filter-empty'].hidden, false);
  assert.equal(controls['reset-filter'].hidden, false);
  controls['violations-only'].checked = true;
  controls['violations-only'].fire('change');
  assert.equal(location.searchParams.get('violated'), '1');
  controls['reset-filter'].fire('click');
  assert.ok(rows.every(row => !row.hidden));
  assert.equal(controls['filter-empty'].hidden, true);
  assert.equal(controls['experiment-region'].hidden, false);
  assert.equal(controls.search.focused, true);
  assert.equal(location.search, '?theme=dark&keep=yes');
});

test('Escape clears the search while preserving the violations filter', () => {
  const { controls, location, rows } = start({ query: '?violated=1&q=no-double-charge' });
  assert.deepEqual(rows.map(row => row.hidden), [false, true, true, true]);
  let prevented = false;
  controls.search.fire('keydown', { key: 'Escape', preventDefault() { prevented = true; } });
  assert.ok(prevented);
  assert.equal(location.search, '?violated=1');
  assert.deepEqual(rows.map(row => row.hidden), [false, true, false, true]);
});

test('theme switch works on a report with no experiments', () => {
  const { controls, location, root, changes } = start({ empty: true });
  assert.equal(changes.length, 0);
  controls.theme.fire('click');
  assert.equal(root.dataset.theme, 'light');
  assert.equal(location.searchParams.get('theme'), 'light');
  controls.theme.fire('click');
  assert.equal(root.dataset.theme, 'dark');
  assert.equal(location.searchParams.get('theme'), 'dark');
});

test('clipboard success announces the result and ignores repeat activation in flight', async () => {
  const copied = [];
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  const { copy, controls } = start({ clipboard: { writeText: text => { copied.push(text); return pending; } } });
  const first = copy.fire('click');
  await copy.fire('click');
  assert.equal(copy.getAttribute('aria-disabled'), 'true');
  assert.deepEqual(copied, ['go run ./cmd/breakpoint replay']);
  complete();
  await first;
  assert.equal(copy.getAttribute('aria-disabled'), undefined);
  assert.equal(controls['copy-status-0'].textContent, 'Command copied.');
});

test('clipboard failure focuses and selects the reproduction', async () => {
  const { copy, controls, copySelected } = start({ clipboard: { writeText: async () => { throw new Error('denied'); } } });
  await copy.fire('click');
  assert.equal(controls['repro-0'].focused, true);
  assert.equal(copySelected.node, controls['repro-0']);
  assert.match(controls['copy-status-0'].textContent, /Copy the selected command manually/);
});
