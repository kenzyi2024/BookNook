import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { applyTheme, DEFAULT_THEME, THEMES } from '../lib/themes';

const ThemeContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);

const KEY = 'booknook_theme';
const DARK_KEY = 'booknook_dark';
const HIDE_REFLECT_KEY = 'booknook_hide_reflect';

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => (THEMES[localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : DEFAULT_THEME));
  const [dark, setDarkState] = useState(() => localStorage.getItem(DARK_KEY) === '1');
  const [hideReflections, setHideReflectionsState] = useState(() => localStorage.getItem(HIDE_REFLECT_KEY) === '1');

  useEffect(() => {
    applyTheme(theme, dark);
  }, [theme, dark]);

  // A theme that's no longer offered (terracotta, the old default) becomes the new default.
  const setTheme = useCallback((wanted) => {
    const id = THEMES[wanted] ? wanted : DEFAULT_THEME;
    localStorage.setItem(KEY, id);
    setThemeState(id);
  }, []);

  const toggleDark = useCallback(() => {
    setDarkState((d) => {
      const next = !d;
      localStorage.setItem(DARK_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const setHideReflections = useCallback((hide) => {
    localStorage.setItem(HIDE_REFLECT_KEY, hide ? '1' : '0');
    setHideReflectionsState(hide);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, dark, toggleDark, hideReflections, setHideReflections }),
    [theme, setTheme, dark, toggleDark, hideReflections, setHideReflections]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
