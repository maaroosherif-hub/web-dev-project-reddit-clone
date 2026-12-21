import { useState } from 'react';
import { getTheme, setTheme } from '../../utils/theme.js';
import { Icon } from '../ui/Icon/Icon.jsx';

// The sun / moon button in the navbar. Works for guests too.
// The state only decides which icon to show; setTheme() does the real switch.
export function ThemeToggle() {
  const [theme, setThemeState] = useState(getTheme);
  const isDark = theme === 'dark';

  function toggle() {
    const next = isDark ? 'light' : 'dark';
    setTheme(next);
    setThemeState(next);
  }

  return (
    <button
      type="button"
      className="navbar-icon-button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
    >
      <Icon name={isDark ? 'sun' : 'moon'} />
    </button>
  );
}
