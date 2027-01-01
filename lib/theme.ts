import { useSyncExternalStore } from 'react';
import { DARK_QUERY, THEME_KEY } from './theme-script';

export type Theme = 'light' | 'dark';

const CHANGED = 'sportlk:theme-changed';

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

function savedTheme(): Theme | undefined {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return isTheme(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function show(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  window.dispatchEvent(new Event(CHANGED));
}

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is closed.
  }
  show(theme);
}

/** Follows a change in another tab, and the computer's setting until the admin picks a theme. */
function subscribe(onChange: () => void) {
  const system = window.matchMedia(DARK_QUERY);
  const followSystem = () => {
    if (!savedTheme()) show(system.matches ? 'dark' : 'light');
  };
  const followTab = (event: StorageEvent) => {
    if (event.key === THEME_KEY) show(savedTheme() ?? (system.matches ? 'dark' : 'light'));
  };
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', followTab);
  system.addEventListener('change', followSystem);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', followTab);
    system.removeEventListener('change', followSystem);
  };
}

const shownTheme = (): Theme => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

export const useTheme = (): Theme => useSyncExternalStore(subscribe, shownTheme, () => 'light');
