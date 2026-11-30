import { memo } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAppDispatch } from '../context/AppProvider.jsx';

// Reads only dispatch + its theme prop, so page and filter changes skip it.
export const ThemeToggle = memo(function ThemeToggle({ theme }) {
  const dispatch = useAppDispatch();
  const isDark = theme === 'dark';
  return (
    <button
      type='button'
      aria-pressed={isDark}
      aria-label='Dark theme'
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      {isDark ? <Moon aria-hidden='true' /> : <Sun aria-hidden='true' />}
    </button>
  );
});
