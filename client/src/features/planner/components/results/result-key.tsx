import { resultLabels } from "../../utils/results";
import styles from "./results.module.css";

export function ResultKey() {
  return (
    <p className={styles.key}>
      {Object.values(resultLabels).map(({ sign, name }) => (
        <span key={name}>
          <b aria-hidden="true">{sign}</b> {name}
        </span>
      ))}
    </p>
  );
}
