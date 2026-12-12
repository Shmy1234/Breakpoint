package report

const reportScript = `
(() => {
  const errorBox = document.getElementById('interactive-error');
  const params = new URLSearchParams(location.search);
  const announceError = message => { errorBox.textContent = message; errorBox.hidden = false; };
  const updateLocation = () => {
    const query = params.toString();
    const search = query ? '?' + query : '';
    if (search !== location.search) {
      history.replaceState(null, '', location.pathname + search + location.hash);
    }
  };
  const initializeGraph = () => {
    const service = document.getElementById('service');
    if (!service) return;
    const edgeSelect = document.getElementById('edge');
    const nodes = Array.from(document.querySelectorAll('#dependency-diagram [data-service]'));
    const edges = Array.from(document.querySelectorAll('#dependency-diagram [data-caller]'));
    const tableRows = Array.from(document.querySelectorAll('#dependency-table tbody tr'));
    const caseEdges = Array.from(document.querySelectorAll('[data-case-edge]')).map(item => item.dataset.caseEdge);
    const key = item => item.dataset.caller + '>' + item.dataset.callee;
    const setClass = (element, name, active) => {
      if (element.classList && typeof element.classList.toggle === 'function') {
        element.classList.toggle(name, active);
      }
    };
    edges.forEach(edge => setClass(edge, 'implicated', caseEdges.includes(key(edge))));
    const apply = () => {
      const selected = service.value;
      const pair = edgeSelect ? edgeSelect.value : '';
      const [from, to] = pair.split('>');
      const touches = item => selected
        ? item.dataset.caller === selected || item.dataset.callee === selected
        : Boolean(pair) && key(item) === pair;
      nodes.forEach(node => setClass(node, 'selected', selected ? node.dataset.service === selected : Boolean(pair) && (node.dataset.service === from || node.dataset.service === to)));
      edges.forEach(edge => setClass(edge, 'selected', touches(edge)));
      tableRows.forEach(row => setClass(row, 'selected', touches(row)));
      if (selected) params.set('service', selected); else params.delete('service');
      if (pair) params.set('edge', pair); else params.delete('edge');
      updateLocation();
    };
    const flash = pair => {
      edges.forEach(edge => setClass(edge, 'flash', false));
      const target = edges.find(edge => key(edge) === pair);
      if (!target) return;
      if (target.getBoundingClientRect) target.getBoundingClientRect();
      setClass(target, 'flash', true);
    };
    const chooseService = value => {
      service.value = value;
      if (edgeSelect) edgeSelect.value = '';
      apply();
    };
    const chooseEdge = value => {
      if (!edgeSelect) return;
      edgeSelect.value = value;
      service.value = '';
      apply();
      flash(value);
    };
    const initialService = params.get('service') || '';
    const initialEdge = params.get('edge') || '';
    if (nodes.some(node => node.dataset.service === initialService)) service.value = initialService;
    else if (edgeSelect && edges.some(edge => key(edge) === initialEdge)) edgeSelect.value = initialEdge;
    service.addEventListener('change', () => chooseService(service.value));
    if (edgeSelect) edgeSelect.addEventListener('change', () => chooseEdge(edgeSelect.value));
    nodes.forEach(node => {
      node.addEventListener('click', () => chooseService(service.value === node.dataset.service ? '' : node.dataset.service));
    });
    edges.forEach(edge => {
      edge.addEventListener('click', () => chooseEdge(edgeSelect && edgeSelect.value === key(edge) ? '' : key(edge)));
    });
    apply();
    return chooseEdge;
  };
  const initializeCases = chooseEdge => {
    const cases = Array.from(document.querySelectorAll('[data-case-edge]'));
    const links = Array.from(document.querySelectorAll('[data-case-link]'));
    if (cases.length === 0) return;
    const select = (id, highlight) => {
      const target = cases.find(item => item.id === id) || cases[0];
      cases.forEach(item => item.classList.toggle('selected', item === target));
      links.forEach(link => {
        if (link.getAttribute('href') === '#' + target.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      if (highlight && chooseEdge) chooseEdge(target.dataset.caseEdge);
    };
    links.forEach(link => link.addEventListener('click', () => select(link.getAttribute('href').slice(1), true)));
    window.addEventListener('hashchange', () => {
      if (cases.some(item => '#' + item.id === location.hash)) select(location.hash.slice(1), true);
    });
    select(location.hash.slice(1), false);
  };
  const initializeFilters = () => {
    const search = document.getElementById('search');
    if (!search) return;
    const faultKind = document.getElementById('fault-kind');
    const only = document.getElementById('violations-only');
    const rows = Array.from(document.querySelectorAll('#experiments tbody tr'));
    const reset = document.getElementById('reset-filter');
    const region = document.getElementById('experiment-region');
    const empty = document.getElementById('filter-empty');
    const status = document.getElementById('filter-status');
    const apply = () => {
      const query = search.value.trim();
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
      const kind = faultKind ? faultKind.value : '';
      let visible = 0;
      rows.forEach(row => {
        const fault = row.cells[1].textContent;
        const invariants = row.dataset.violated === 'true' ? row.cells[3].textContent : '';
        const searchable = (fault + ' ' + invariants).toLowerCase();
        row.hidden = (only.checked && row.dataset.violated !== 'true') ||
          (kind !== '' && row.dataset.kind !== kind) ||
          !terms.every(term => searchable.includes(term));
        if (!row.hidden) visible++;
      });
      empty.hidden = visible !== 0;
      region.hidden = visible === 0;
      reset.hidden = search.value === '' && !only.checked && kind === '';
      const message = visible + ' of ' + rows.length + ' simulated experiments';
      if (message !== status.textContent) status.textContent = message;
      if (query) params.set('q', query); else params.delete('q');
      if (kind) params.set('kind', kind); else params.delete('kind');
      if (only.checked) params.set('violated', '1'); else params.delete('violated');
      updateLocation();
    };
    search.value = params.get('q') || '';
    if (faultKind) {
      const initialKind = params.get('kind') || '';
      if (rows.some(row => row.dataset.kind === initialKind)) faultKind.value = initialKind;
      faultKind.addEventListener('change', apply);
    }
    only.checked = params.get('violated') === '1';
    search.addEventListener('input', apply);
    only.addEventListener('change', apply);
    search.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || search.value === '') return;
      event.preventDefault();
      search.value = '';
      apply();
    });
    reset.addEventListener('click', () => {
      search.focus();
      search.value = '';
      if (faultKind) faultKind.value = '';
      only.checked = false;
      apply();
    });
    apply();
  };
  const initializeCopy = () => {
    document.querySelectorAll('[data-copy]').forEach(button => {
      button.addEventListener('click', async () => {
        if (button.getAttribute('aria-disabled') === 'true') return;
        const command = document.getElementById(button.dataset.copy);
        const status = document.getElementById(button.getAttribute('aria-describedby'));
        button.setAttribute('aria-disabled', 'true');
        status.textContent = 'Copying command...';
        try {
          if (!navigator.clipboard) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(command.textContent.trim());
          status.textContent = 'Command copied.';
        } catch (error) {
          command.focus();
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(command);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          status.textContent = selection ? 'Clipboard unavailable. Copy the selected command manually.' : 'Clipboard unavailable. Select and copy the command manually.';
        } finally {
          button.removeAttribute('aria-disabled');
        }
      });
    });
  };
` + replayScript + `
  try {
    document.querySelector('main').setAttribute('aria-busy', 'true');
    initializeCases(initializeGraph());
    initializeFilters();
    initializeCopy();
    initializeReplay();
    document.documentElement.classList.add('enhanced');
  } catch (error) {
    announceError('Interactive controls could not start. All report evidence remains available below. Reload this file to retry.');
  } finally {
    document.querySelector('main').setAttribute('aria-busy', 'false');
  }
})();
`
