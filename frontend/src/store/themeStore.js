import { create } from 'zustand';

const THEME_KEY = 'quizarena_theme';

function getInitialTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function applyThemeToDom(theme) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

const initialTheme = getInitialTheme();
applyThemeToDom(initialTheme);

export const useThemeStore = create((set, get) => ({
  theme: initialTheme,

  setTheme: (nextTheme) => {
    const resolved = nextTheme === 'dark' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch {
      // ignore storage errors
    }
    applyThemeToDom(resolved);
    set({ theme: resolved });
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
}));
