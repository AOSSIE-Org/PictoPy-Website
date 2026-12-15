/**
 * Source for the inline script that sets the `dark` class on `<html>` before first paint.
 *
 * Without this, server-rendered HTML never has the class (theme is resolved inside a
 * `useEffect` in `src/context/theme-provider.tsx`), so a visitor who saved the dark theme
 * sees a flash of the light theme until React hydrates. This mirrors the provider's own
 * resolution logic exactly: same localStorage key ("theme"), same stored values ("dark" /
 * "light"), same system-preference fallback, same class ("dark") on the same element
 * (`document.documentElement`), so it must be kept in sync with that file by hand.
 *
 * Built as a function stringified into an IIFE (rather than a hand-written template string)
 * so this source is type-checked and lintable, while still producing a plain inline <script>
 * body with no imports or external dependencies.
 *
 * `themeInit` is exported as well so tests can call it directly: going through
 * `eval` would hide it from V8 coverage.
 */
export function themeInit() {
  try {
    const storedTheme = localStorage.getItem("theme");
    let dark: boolean;
    if (storedTheme === "dark") {
      dark = true;
    } else if (storedTheme === "light") {
      dark = false;
    } else {
      dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    if (dark) {
      document.documentElement.classList.add("dark");
    }
  } catch {
    // localStorage/matchMedia unavailable (private browsing, disabled storage, etc).
    // Leave the element as server-rendered; the ThemeProvider effect resolves it later.
  }
}

export const THEME_INIT_SCRIPT = `(${themeInit.toString()})();`;
