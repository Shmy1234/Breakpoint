package report

const reportScript = `
(() => {
  const errorBox = document.getElementById('interactive-error');
  const params = new URLSearchParams(location.search);
  const announceError = message => { errorBox.textContent = message; errorBox.hidden = false; };
  const updateLocation = () => {
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
  };
  const themeButton = document.getElementById('theme');
  const applyTheme = () => {
    const light = params.get('theme') === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    themeButton.textContent = light ? 'Dark theme' : 'Light theme';
    themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  };
  const initializeFilters = () => {
    const search = document.getElementById('search');
    if (!search) return;
    const only = document.getElementById('violations-only');
    const rows = Array.from(document.querySelectorAll('#experiments tbody tr'));
    const apply = () => {
      const query = search.value.trim().toLowerCase();
      let visible = 0;
      rows.forEach(row => {
        row.hidden = !row.textContent.toLowerCase().includes(query) || (only.checked && row.dataset.violated !== 'true');
        if (!row.hidden) visible++;
      });
      document.getElementById('filter-empty').hidden = visible !== 0;
      document.getElementById('experiments').hidden = visible === 0;
      document.getElementById('filter-status').textContent = visible + ' of ' + rows.length + ' simulated experiments';
      if (query) params.set('q', search.value); else params.delete('q');
      if (only.checked) params.set('violated', '1'); else params.delete('violated');
      updateLocation();
    };
    search.value = params.get('q') || '';
    only.checked = params.get('violated') === '1';
    search.addEventListener('input', apply);
    only.addEventListener('change', apply);
    document.getElementById('reset-filter').addEventListener('click', () => { search.value = ''; only.checked = false; apply(); search.focus(); });
    apply();
  };
  const initializeCopy = () => {
    document.querySelectorAll('[data-copy]').forEach(button => {
      button.addEventListener('click', async () => {
        const command = document.getElementById(button.dataset.copy);
        const status = button.closest('.failure').querySelector('.copy-status');
        button.disabled = true;
        button.textContent = 'Copying...';
        status.textContent = '';
        try {
          if (!navigator.clipboard) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(command.textContent.trim());
          status.textContent = 'Command copied. Run it from the repository root; exit 1 confirms the failure.';
        } catch (error) {
          command.focus();
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(command);
          selection.removeAllRanges();
          selection.addRange(range);
          status.textContent = 'Clipboard unavailable. The command is selected; copy it manually.';
        } finally {
          button.disabled = false;
          button.textContent = 'Copy command';
        }
      });
    });
  };
  try {
    document.querySelector('main').setAttribute('aria-busy', 'true');
    applyTheme();
    themeButton.addEventListener('click', () => { params.set('theme', params.get('theme') === 'light' ? 'dark' : 'light'); applyTheme(); updateLocation(); });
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
