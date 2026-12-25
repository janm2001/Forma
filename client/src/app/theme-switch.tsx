"use client";
import { useState } from "react";

export function ThemeSwitch({ initialMode }: { initialMode: "light" | "dark" }) {
  const [mode, setMode] = useState(initialMode);
  const next = mode === "dark" ? "light" : "dark";
  function switchTheme() {
    document.documentElement.dataset.mode = next;
    // biome-ignore lint/suspicious/noDocumentCookie: fixed theme values also work in browsers without Cookie Store.
    document.cookie = `forma-theme=${next}; Max-Age=31536000; Path=/; SameSite=Lax`;
    setMode(next);
  }
  return (
    <button
      className="theme"
      type="button"
      onClick={switchTheme}
      aria-label={`Switch to ${next} mode`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path
          d={
            next === "light"
              ? "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4"
              : "M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15Z"
          }
        />
      </svg>
    </button>
  );
}
