import { afterEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import {
  resolveTheme,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

function mockSystemDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: dark && query === "(prefers-color-scheme: dark)",
    })),
  );
}

const runInitScript = () => new Function(THEME_INIT_SCRIPT)();

const isDarkDocument = () => document.documentElement.classList.contains("dark");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("resolveTheme", () => {
  it.each([
    { stored: "dark", systemDark: false, expected: "dark" },
    { stored: "dark", systemDark: true, expected: "dark" },
    { stored: "light", systemDark: true, expected: "light" },
    { stored: "light", systemDark: false, expected: "light" },
    { stored: null, systemDark: true, expected: "dark" },
    { stored: null, systemDark: false, expected: "light" },
    { stored: "garbage", systemDark: true, expected: "dark" },
    { stored: "garbage", systemDark: false, expected: "light" },
    { stored: "", systemDark: true, expected: "dark" },
  ])(
    "resolves stored=$stored, systemDark=$systemDark to $expected",
    ({ stored, systemDark, expected }) => {
      expect(resolveTheme(stored, systemDark)).toBe(expected);
    },
  );

  it("property: dark only for stored dark, or a non-light stored value with a dark system", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<string | null>("dark", "light", "garbage", "", null),
        fc.boolean(),
        (stored, systemDark) => {
          const expected =
            stored === "dark" || (stored !== "light" && systemDark)
              ? "dark"
              : "light";
          expect(resolveTheme(stored, systemDark)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it.each([
    { stored: "dark", systemDark: false, expectedDark: true },
    { stored: "light", systemDark: true, expectedDark: false },
    { stored: "light", systemDark: false, expectedDark: false },
    { stored: null, systemDark: true, expectedDark: true },
    { stored: null, systemDark: false, expectedDark: false },
    { stored: "garbage", systemDark: true, expectedDark: true },
  ])(
    "applies the dark class before paint for stored=$stored, systemDark=$systemDark",
    ({ stored, systemDark, expectedDark }) => {
      if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
      mockSystemDark(systemDark);
      runInitScript();
      expect(isDarkDocument()).toBe(expectedDark);
    },
  );

  it("agrees with resolveTheme for every stored/system combination", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<string | null>("dark", "light", "garbage", "", null),
        fc.boolean(),
        (stored, systemDark) => {
          localStorage.clear();
          document.documentElement.classList.remove("dark");
          if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
          mockSystemDark(systemDark);
          runInitScript();
          expect(isDarkDocument()).toBe(
            resolveTheme(stored, systemDark) === "dark",
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it("does not throw when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError: storage blocked");
    });
    mockSystemDark(true);
    expect(() => runInitScript()).not.toThrow();
    expect(isDarkDocument()).toBe(false);
  });
});
