import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { reportScript } from './check-report.mjs';

const html = await readFile(new URL('../demo/index.html', import.meta.url), 'utf8');
const script = reportScript(html);

function classList() {
  const names = new Set();
  return {
    add: name => names.add(name),
    has: name => names.has(name),
    toggle: (name, force) => (force ? names.add(name) : names.delete(name)),
  };
}

function control() {
  const listeners = new Map();
  const attributes = new Map();
  return {
    hidden: false,
    checked: false,
    value: '',
    textContent: '',
    dataset: {},
    classList: classList(),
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
    dataset: { violated: String(Boolean(invariant)), kind: fault.split(':')[1] || '' },
  };
}

function graphItem(dataset) {
  const item = control();
  item.dataset = dataset;
  return item;
}

function start({ query = '', clipboard, empty = false, withCases = false } = {}) {
  const ids = ['interactive-error', 'service', 'edge', 'search', 'fault-kind', 'violations-only', 'reset-filter',
    'experiment-region', 'filter-empty', 'filter-status', 'repro-0', 'copy-status-0'];
  const controls = Object.fromEntries(ids.map(id => [id, control()]));
  if (empty) {
    delete controls.search;
    delete controls.service;
    delete controls['fault-kind'];
  }
  const nodes = ['orders', 'payments', 'fraud'].map(service => graphItem({ service }));
  const edges = [
    graphItem({ caller: 'orders', callee: 'payments' }),
    graphItem({ caller: 'payments', callee: 'fraud' }),
  ];
  const tableRows = [
    graphItem({ caller: 'orders', callee: 'payments' }),
    graphItem({ caller: 'payments', callee: 'fraud' }),
  ];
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
  const root = { dataset: {}, classList: classList() };
  const cases = withCases ? [
    Object.assign(graphItem({ caseEdge: 'orders>payments' }), { id: 'case-1' }),
    Object.assign(graphItem({ caseEdge: 'payments>fraud' }), { id: 'case-2' }),
  ] : [];
  const caseLinks = withCases ? cases.map(item => {
    const link = control();
    link.setAttribute('href', '#' + item.id);
    return link;
  }) : [];
  const queryMap = {
    '[data-copy]': [copy],
    '#experiments tbody tr': rows,
    '#dependency-diagram [data-service]': nodes,
    '#dependency-diagram [data-caller]': edges,
    '#dependency-table tbody tr': tableRows,
    '[data-case-edge]': cases,
    '[data-case-link]': caseLinks,
  };
  const document = {
    getElementById: id => controls[id],
    querySelector: () => main,
    querySelectorAll: selector => queryMap[selector] ?? [],
    documentElement: root,
    createRange: () => ({ selectNodeContents(node) { copySelected.node = node; } }),
  };
  const windowListeners = new Map();
  const window = {
    getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
    addEventListener: (name, listener) => windowListeners.set(name, listener),
    fire: (name, event = {}) => windowListeners.get(name)?.(event),
  };
  const history = {
    replaceState(state, title, url) {
      changes.push(url);
      location.search = new URL(url, location).search;
    },
  };
  runInNewContext(script, { document, window, history, location, navigator: { clipboard }, URLSearchParams });
  return { controls, copy, copySelected, location, main, root, rows, nodes, edges, tableRows, cases, caseLinks, window, changes };
}

test('initial URL restores search terms and violation filtering', () => {
  const { controls, location, main, root, rows, changes } = start({
    query: '?q=++LATENCY+payments++&violated=1&keep=yes',
  });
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
  const { controls, location, rows } = start({ query: '?keep=yes' });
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
  assert.equal(location.search, '?keep=yes');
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

test('an empty report enhances without changing the URL or reporting an error', () => {
  const { controls, root, changes } = start({ empty: true });
  assert.equal(changes.length, 0);
  assert.equal(controls['interactive-error'].textContent, '');
  assert.ok(root.classList.has('enhanced'));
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

test('service highlight synchronizes diagram nodes, edges, dependency table and URL', () => {
  const { controls, nodes, edges, tableRows, location } = start({ query: '?service=payments' });
  assert.equal(controls.service.value, 'payments');
  assert.deepEqual(nodes.map(node => node.classList.has('selected')), [false, true, false]);
  assert.deepEqual(edges.map(edge => edge.classList.has('selected')), [true, true]);
  assert.deepEqual(tableRows.map(row => row.classList.has('selected')), [true, true]);
  nodes[0].fire('click');
  assert.equal(controls.service.value, 'orders');
  assert.equal(location.searchParams.get('service'), 'orders');
  assert.deepEqual(edges.map(edge => edge.classList.has('selected')), [true, false]);
  nodes[0].fire('click');
  assert.equal(controls.service.value, '');
  assert.equal(location.searchParams.get('service'), null);
});

test('fault type filter combines with search and violations filter and clears on reset', () => {
  const { controls, rows, location } = start({ query: '?kind=latency&violated=1' });
  assert.equal(controls['fault-kind'].value, 'latency');
  assert.deepEqual(rows.map(row => row.hidden), [false, true, false, true]);
  assert.equal(controls['reset-filter'].hidden, false);
  controls['fault-kind'].value = 'crash';
  controls['fault-kind'].fire('change');
  assert.ok(rows.every(row => row.hidden));
  assert.equal(location.searchParams.get('kind'), 'crash');
  controls['reset-filter'].fire('click');
  assert.equal(controls['fault-kind'].value, '');
  assert.equal(location.search, '');
  assert.ok(rows.every(row => !row.hidden));
});

test('dependency selection highlights one edge, its endpoints and table row, and clears the service', () => {
  const { controls, nodes, edges, tableRows, location } = start({ query: '?edge=payments%3Efraud' });
  assert.equal(controls.edge.value, 'payments>fraud');
  assert.deepEqual(nodes.map(node => node.classList.has('selected')), [false, true, true]);
  assert.deepEqual(edges.map(edge => edge.classList.has('selected')), [false, true]);
  assert.deepEqual(tableRows.map(row => row.classList.has('selected')), [false, true]);
  nodes[0].fire('click');
  assert.equal(controls.edge.value, '');
  assert.equal(location.searchParams.get('edge'), null);
  edges[0].fire('click');
  assert.equal(controls.service.value, '');
  assert.equal(location.searchParams.get('edge'), 'orders>payments');
  assert.equal(edges[0].classList.has('flash'), true);
});

test('incident chronology selects a case in the drawer and highlights its implicated edge', () => {
  const { controls, edges, cases, caseLinks, location } = start({ withCases: true });
  assert.deepEqual(edges.map(edge => edge.classList.has('implicated')), [true, true]);
  assert.deepEqual(cases.map(item => item.classList.has('selected')), [true, false]);
  assert.equal(caseLinks[0].getAttribute('aria-current'), 'true');
  assert.equal(caseLinks[1].getAttribute('aria-current'), undefined);
  caseLinks[1].fire('click');
  assert.deepEqual(cases.map(item => item.classList.has('selected')), [false, true]);
  assert.equal(caseLinks[0].getAttribute('aria-current'), undefined);
  assert.equal(caseLinks[1].getAttribute('aria-current'), 'true');
  assert.equal(controls.edge.value, 'payments>fraud');
  assert.equal(location.searchParams.get('edge'), 'payments>fraud');
  assert.equal(edges[1].classList.has('selected'), true);
  assert.equal(edges[1].classList.has('flash'), true);
});
