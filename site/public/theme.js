(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try {
    const saved = localStorage.getItem('daily-run-theme');
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch (error) {
    console.warn('Theme preference could not be read; using the system setting.', error);
  }
  function apply() {
    const dark = preference === 'dark' || (preference === 'system' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#101820' : '#f5f8fc';
    document.querySelectorAll('[data-theme-option]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeOption === preference));
    });
    document.querySelectorAll('[data-theme-image]').forEach(source => {
      source.media = dark ? 'all' : 'not all';
    });
  }
  apply();
  system.addEventListener('change', apply);
  addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('[data-theme-option]').forEach(button => button.addEventListener('click', () => {
      preference = button.dataset.themeOption;
      apply();
      try {
        if (preference === 'system') localStorage.removeItem('daily-run-theme');
        else localStorage.setItem('daily-run-theme', preference);
      } catch (error) {
        console.warn('Theme changed for this page, but the preference could not be saved.', error);
      }
    }));
  });
})();
