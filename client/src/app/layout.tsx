import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./colors.css";
import "./globals.css";
import { ThemeSwitch } from "./theme-switch";

export const metadata: Metadata = { title: "Connections · Forma", robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const mode = (await cookies()).get("forma-theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang="en" data-mode={mode}>
      <body>
        <header>
          <div className="logo">
            <svg width="40" height="33" viewBox="0 0 52 42" aria-hidden="true">
              <path fill="var(--mark)" d="M22 1H52L46 12H28L24 19H39L33 29H18L11 41H0Z" />
            </svg>
            Forma
          </div>
          <ThemeSwitch initialMode={mode} />
        </header>
        {children}
      </body>
    </html>
  );
}
