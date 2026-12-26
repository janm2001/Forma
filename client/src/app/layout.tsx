import { SyncProvider } from "@/shared/sync";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./colors.css";
import "./globals.css";
import { Navigation } from "./navigation";

export const metadata: Metadata = {
  title: { default: "Forma", template: "%s · Forma" },
  robots: { index: false },
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const mode = (await cookies()).get("forma-theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang="en" data-mode={mode}>
      <body>
        <Navigation initialMode={mode} />
        <SyncProvider>
          <main>{children}</main>
        </SyncProvider>
      </body>
    </html>
  );
}
