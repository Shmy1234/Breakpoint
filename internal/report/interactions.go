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
  const initializeFilters = () => {
    const search = document.getElementById('search');
    if (!search) return;
    const only = document.getElementById('violations-only');
    const rows = Array.from(document.querySelectorAll('#experiments tbody tr'));
    const reset = document.getElementById('reset-filter');
    const region = document.getElementById('experiment-region');
    const empty = document.getElementById('filter-empty');
    const status = document.getElementById('filter-status');
    const apply = () => {
      const query = search.value.trim();
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
      let visible = 0;
      rows.forEach(row => {
        const fault = row.cells[1].textContent;
        const invariants = row.dataset.violated === 'true' ? row.cells[3].textContent : '';
        const searchable = (fault + ' ' + invariants).toLowerCase();
        row.hidden = (only.checked && row.dataset.violated !== 'true') || !terms.every(term => searchable.includes(term));
        if (!row.hidden) visible++;
      });
      empty.hidden = visible !== 0;
      region.hidden = visible === 0;
      reset.hidden = search.value === '' && !only.checked;
      const message = visible + ' of ' + rows.length + ' simulated experiments';
      if (message !== status.textContent) status.textContent = message;
      if (query) params.set('q', query); else params.delete('q');
      if (only.checked) params.set('violated', '1'); else params.delete('violated');
      updateLocation();
    };
    search.value = params.get('q') || '';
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
  try {
    document.querySelector('main').setAttribute('aria-busy', 'true');
    applyTheme();
    systemTheme.addEventListener('change', applyTheme);
    themeButton.addEventListener('click', () => {
      params.set('theme', document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
      applyTheme();
      updateLocation();
    });
    initializeFilters();
    initializeCopy();
    document.documentElement.classList.add('enhanced');
  } catch (error) {
    announceError('Interactive controls could not start. All report evidence remains available below. Reload this file to retry.');
  } finally {
    document.querySelector('main').setAttribute('aria-busy', 'false');
  }
})();
`
