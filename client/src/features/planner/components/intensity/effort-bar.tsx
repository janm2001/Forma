import type { Intensity } from "@forma/contracts";
import { minutes } from "../../utils/amounts";
import { effortKeys, effortZones, totalS } from "../../utils/effort-zones";
import styles from "./intensity.module.css";

export function EffortBar({
  values,
  longest,
  name,
}: {
  values: Intensity;
  longest: number;
  name: string;
}) {
  return (
    <div className={styles.effortBar} style={{ width: `${(totalS(values) / longest) * 100}%` }}>
      {effortKeys.map(
        (key) =>
          values[key] > 0 && (
            <span
              key={key}
              className={styles.effortPart}
              data-zone={key}
              style={{ flexGrow: values[key] }}
              title={`${name}: ${effortZones[key]} ${minutes(values[key])}`}
            />
          ),
      )}
    </div>
  );
}
