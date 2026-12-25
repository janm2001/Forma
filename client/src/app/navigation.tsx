"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./navigation.module.css";
import { pages } from "./pages";
import { ThemeSwitch } from "./theme-switch";

const icons = {
  "/": (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  "/calendar": (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18M7 14h2m4 0h4M7 17h2" />
    </>
  ),
  "/workouts": (
    <>
      <circle cx="12" cy="14" r="8" />
      <path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4" />
    </>
  ),
  "/journal": (
    <path d="M20 3H7a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h13V3ZM4 18a3 3 0 0 0 3 3h13m-1-6v6M9 7h6m-6 4h4" />
  ),
  "/planning": <path d="M5 22V4c5-5 9 4 16-1v11c-7 5-11-4-16 1" />,
  "/connections": (
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19" />
  ),
};

export function Navigation({ initialMode }: { initialMode: "light" | "dark" }) {
  const pathname = usePathname();

  return (
    <header className={styles.header}>
      <Link className={styles.logo} href={pages.overview.href}>
        <svg width="40" height="33" viewBox="0 0 52 42" aria-hidden="true">
          <path fill="var(--mark)" d="M22 1H52L46 12H28L24 19H39L33 29H18L11 41H0Z" />
        </svg>
        Forma
      </Link>
      <nav aria-label="Primary" className={styles.links}>
        {Object.values(pages).map(({ title, href }) => (
          <Link
            key={href}
            href={href}
            aria-label={title}
            aria-current={pathname === href ? "page" : undefined}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icons[href]}
            </svg>
            <span>{title}</span>
          </Link>
        ))}
      </nav>
      <ThemeSwitch initialMode={initialMode} />
    </header>
  );
}
