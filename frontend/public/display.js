// Apply the saved preference before React renders. This external script works
// under the application's self-only script policy.
(() => {
  const key = 'quizscan.display';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');
  function apply(value) {
    const mode = ['light', 'dark'].includes(value) ? value : 'system';
    const dark = mode === 'dark' || (mode === 'system' && system.matches);
    root.dataset.mode = mode;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    if (color) color.content = dark ? '#111a18' : '#f8f7f1';
    window.dispatchEvent(new Event('quizscan:display'));
  }

  let initial;
  try { initial = localStorage.getItem(key); } catch { /* Storage disabled. */ }
  apply(initial);
  system.addEventListener('change', () => apply(root.dataset.mode));
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  window.addEventListener('quizscan:set-display', e => {
    apply(e.detail);
    try { localStorage.setItem(key, root.dataset.mode); } catch { /* Use in-memory preference. */ }
  });
})();
