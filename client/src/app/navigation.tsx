"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./navigation.module.css";
import { menu, pages, tools } from "./pages";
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
  "/workouts": (
    <>
      <circle cx="12" cy="14" r="8" />
      <path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4" />
    </>
  ),
  "/planner": <path d="M3 5H21V21H3Z M7 3V7M17 3V7M3 10H21M8 15H11" />,
  "/principles": <path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21" />,
  "/settings": <path d="M5 21V14M5 10V3M12 21V12M12 8V3M19 21V16M19 12V3M2 14H8M9 8H15M16 16H22" />,
  "/connections": (
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19" />
  ),
};

function Icon({ href }: { href: keyof typeof icons }) {
  return (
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
  );
}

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
        {menu.map(({ title, href }) => (
          <Link
            key={href}
            href={href}
            aria-label={title}
            aria-current={pathname === href ? "page" : undefined}
          >
            <Icon href={href} />
            <span>{title}</span>
          </Link>
        ))}
      </nav>
      <div className={styles.tools}>
        {tools.map(({ title, href }) => (
          <Link
            key={href}
            href={href}
            aria-label={title}
            title={title}
            aria-current={pathname === href ? "page" : undefined}
          >
            <Icon href={href} />
          </Link>
        ))}
        <ThemeSwitch initialMode={initialMode} />
      </div>
    </header>
  );
}
