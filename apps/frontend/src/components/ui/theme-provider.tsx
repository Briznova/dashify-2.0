"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
};

const STORAGE_KEY = "dashify-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);
const listeners = new Set<() => void>();
let systemPreference: MediaQueryList | null = null;

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

function getStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function getThemeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): Theme {
  return "light";
}

function notifyThemeChange() {
  listeners.forEach((listener) => listener());
}

function handleSystemThemeChange(event: MediaQueryListEvent) {
  if (getStoredTheme()) return;
  applyTheme(event.matches ? "dark" : "light");
  notifyThemeChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!systemPreference) {
    systemPreference = window.matchMedia("(prefers-color-scheme: dark)");
    systemPreference.addEventListener("change", handleSystemThemeChange);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && systemPreference) {
      systemPreference.removeEventListener("change", handleSystemThemeChange);
      systemPreference = null;
    }
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);
  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // The selected theme remains active until this page is reloaded.
    }
    notifyThemeChange();
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider.");
  return context;
}
