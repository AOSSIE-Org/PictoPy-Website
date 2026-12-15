export type ResolvedTheme = "dark" | "light";

/** localStorage key shared by the pre-paint script below and `ThemeProvider`. */
export const THEME_STORAGE_KEY = "theme";

/**
 * Resolves the effective theme from the stored preference. Only the exact
 * values "dark"/"light" are honoured; anything else (including no stored
 * preference) falls back to the system colour-scheme preference.
 */
export function resolveTheme(
  storedTheme: string | null,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (storedTheme === "dark") return "dark";
  if (storedTheme === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Blocking inline script for the root layout `<head>`: applies the resolved
 * theme's `dark` class before first paint so a reload in dark mode does not
 * flash the light theme while `ThemeProvider` hydrates. Mirrors
 * `resolveTheme`; the `try/catch` covers storage being unavailable (blocked
 * cookies, private mode), in which case the server-rendered default stands.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;
