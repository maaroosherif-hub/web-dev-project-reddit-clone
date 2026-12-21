// Light or dark mode.
// The choice is saved in the browser (localStorage), like the login token.
// With no saved choice we follow the computer's setting (prefers-color-scheme).
// index.html runs the same check before React starts, so the page never flashes white.

const KEY = 'theme';

export function getTheme() {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Sets <html data-theme="..."> : theme.css swaps every colour from that one attribute.
export function setTheme(theme) {
  localStorage.setItem(KEY, theme);
  document.documentElement.dataset.theme = theme;
}
