document.documentElement.classList.add('js');
try {
  const savedTheme = localStorage.getItem('theme');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = savedTheme || (systemDark ? 'dark' : 'light');
} catch (_) {}
document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#0d1220' : '#f2f5f9';
