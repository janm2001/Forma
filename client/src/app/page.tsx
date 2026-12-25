import { readHealth } from "@/features/connections/api";
import { ConnectionCheck } from "@/features/connections/connection-check";
import styles from "./page.module.css";

export default async function HomePage() {
  const health = await readHealth();
  return (
    <main>
      <section className={styles.hero}>
        <div>
          <small>Training journal</small>
          <h1>
            Connections<span>.</span>
          </h1>
          <p>Check your setup before planning your first run.</p>
        </div>
        <div className={styles.art} aria-hidden="true">
          <svg aria-hidden="true" viewBox="92 8 534 504">
            <image href="/assets/athletics.png" width="1536" height="1024" />
          </svg>
        </div>
      </section>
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
          {health ? <strong>Online</strong> : <a href="/">Retry</a>}
        </div>
        <ConnectionCheck health={health} />
      </section>
      <footer>Forma &nbsp; / &nbsp; Personal workspace</footer>
    </main>
  );
}
