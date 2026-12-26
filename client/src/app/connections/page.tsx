import { readHealth } from "@/features/connections/api";
import { ConnectionCheck } from "@/features/connections/connection-check";
import { GarminCheck } from "@/features/library";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";
import styles from "./page.module.css";

export const metadata = { title: pages.connections.title };

export default async function ConnectionsPage() {
  const health = await readHealth();
  return (
    <>
      <PageHeading page={pages.connections} />
      <section aria-label="Connection status">
        <div className={styles.row}>
          <div>
            <h2>Forma API</h2>
            <p>
              {health
                ? "Your local training server is running."
                : "Start both apps with npm run dev, then refresh."}
            </p>
          </div>
          {health ? <strong>Online</strong> : <a href={pages.connections.href}>Retry</a>}
        </div>
        <ConnectionCheck health={health} />
        <GarminCheck health={health} />
      </section>
      <footer>Forma &nbsp; / &nbsp; Personal workspace</footer>
    </>
  );
}
