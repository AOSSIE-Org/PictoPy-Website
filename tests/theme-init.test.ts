import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT, themeInit } from "@/lib/theme-init";

// THEME_INIT_SCRIPT is just `themeInit` stringified into an inline-<script>-ready IIFE; calling
// `themeInit` directly exercises the exact same logic while keeping coverage attributed to it.
const runInitScript = themeInit;

function mockSystemDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: dark && query === "(prefers-color-scheme: dark)" })),
  );
}

const isDarkDocument = () => document.documentElement.classList.contains("dark");

// Runs the exact string the page inlines: global scope, no access to this module.
const runInlineScript = () => new Function(THEME_INIT_SCRIPT)();

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("THEME_INIT_SCRIPT", () => {
  it("applies the dark class when 'dark' is saved", () => {
    localStorage.setItem("theme", "dark");
    mockSystemDark(false);
    runInitScript();
    expect(isDarkDocument()).toBe(true);
  });

  it("does nothing when 'light' is saved", () => {
    localStorage.setItem("theme", "light");
    mockSystemDark(true);
    runInitScript();
    expect(isDarkDocument()).toBe(false);
  });

  it("falls back to the system preference when nothing is saved (dark)", () => {
    mockSystemDark(true);
    runInitScript();
    expect(isDarkDocument()).toBe(true);
  });

  it("falls back to the system preference when nothing is saved (light)", () => {
    mockSystemDark(false);
    runInitScript();
    expect(isDarkDocument()).toBe(false);
  });

  it("does not throw and leaves the class untouched when localStorage throws", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("localStorage disabled");
    });
    mockSystemDark(true);
    expect(() => runInitScript()).not.toThrow();
    expect(isDarkDocument()).toBe(false);
    getItem.mockRestore();
  });

  it("does not throw when matchMedia throws", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => {
        throw new Error("matchMedia unavailable");
      }),
    );
    expect(() => runInitScript()).not.toThrow();
    expect(isDarkDocument()).toBe(false);
  });
});

describe("THEME_INIT_SCRIPT (run as a standalone script)", () => {
  it("applies the dark class when 'dark' is saved, even with a light system preference", () => {
    localStorage.setItem("theme", "dark");
    mockSystemDark(false);
    runInlineScript();
    expect(isDarkDocument()).toBe(true);
  });

  it("does not apply the dark class when 'light' is saved, even with a dark system preference", () => {
    localStorage.setItem("theme", "light");
    mockSystemDark(true);
    runInlineScript();
    expect(isDarkDocument()).toBe(false);
  });

  it("falls back to the system preference (dark) when nothing is saved", () => {
    mockSystemDark(true);
    runInlineScript();
    expect(isDarkDocument()).toBe(true);
  });
});
