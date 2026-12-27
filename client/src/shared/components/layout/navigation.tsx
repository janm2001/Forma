"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";
import styles from "./navigation.module.css";
import { menu, pages, tools } from "./pages";
import { ThemeSwitch } from "./theme-switch";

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
