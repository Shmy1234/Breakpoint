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
  const themeButton = document.getElementById('theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: light)');
  const applyTheme = () => {
    const theme = params.get('theme');
    const light = theme === 'light' || (theme !== 'dark' && systemTheme.matches);
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    themeButton.textContent = light ? 'Dark theme' : 'Light theme';
    themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  };
  const initializeGraph = () => {
    const service = document.getElementById('service');
    if (!service) return;
    const nodes = Array.from(document.querySelectorAll('#dependency-diagram [data-service]'));
    const edges = Array.from(document.querySelectorAll('#dependency-diagram [data-caller]'));
    const tableRows = Array.from(document.querySelectorAll('#dependency-table tbody tr'));
    const setSelected = (element, active) => {
      if (element.classList && typeof element.classList.toggle === 'function') {
        element.classList.toggle('selected', active);
      }
    };
    const applyService = () => {
      const selected = service.value;
      nodes.forEach(node => setSelected(node, Boolean(selected) && node.dataset.service === selected));
      edges.forEach(edge => setSelected(edge, Boolean(selected) && (edge.dataset.caller === selected || edge.dataset.callee === selected)));
      tableRows.forEach(row => setSelected(row, Boolean(selected) && (row.dataset.caller === selected || row.dataset.callee === selected)));
      if (selected) params.set('service', selected); else params.delete('service');
      updateLocation();
    };
    const initial = params.get('service') || '';
    if (nodes.some(node => node.dataset.service === initial)) service.value = initial;
    service.addEventListener('change', applyService);
    nodes.forEach(node => {
      node.addEventListener('click', () => {
        service.value = service.value === node.dataset.service ? '' : node.dataset.service;
        applyService();
      });
    });
    applyService();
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
    applyTheme();
    systemTheme.addEventListener('change', applyTheme);
    themeButton.addEventListener('click', () => {
      params.set('theme', document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
      applyTheme();
      updateLocation();
    });
    initializeGraph();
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
