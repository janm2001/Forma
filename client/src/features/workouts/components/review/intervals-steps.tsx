import { useState } from "react";
import type { Review } from "../../hooks/use-review";
import styles from "./review.module.css";

/** The workout as Intervals.icu reads it, to copy by hand if needed. */
export function IntervalsSteps({
  text,
  review: { request, receipt, found, busy, changed, result },
  isReady,
}: {
  text: string | null;
  review: Review;
  isReady: boolean;
}) {
  const [copy, setCopy] = useState<{ request: Review["request"]; isCopied: boolean }>();
  // A new check needs a new copy.
  const isCurrent = copy && copy.request === request;
  async function copyText() {
    if (!text) return;
    const isCopied = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    setCopy({ request, isCopied });
  }
  return (
    <details className={styles.translation}>
      <summary>Intervals.icu steps</summary>
      <pre>{text}</pre>
      {!receipt && !found && (
        <button
          type="button"
          onClick={copyText}
          disabled={!isReady || busy || changed || !!result?.settingsChanged}
        >
          {isCurrent && copy.isCopied ? "Copied" : "Copy workout"}
        </button>
      )}
      {isCurrent && !copy.isCopied && (
        <p role="status">Select the steps above and copy them manually.</p>
      )}
    </details>
  );
}
