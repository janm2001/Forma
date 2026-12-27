import type { ImportStatus } from "@forma/contracts";
import { plural } from "../../utils/format";

export function ImportFailures({ failures }: Pick<ImportStatus, "failures">) {
  return (
    <details>
      <summary>{plural(failures.length, "run")} to retry</summary>
      <ul>
        {failures.map(({ localDate, name, message }) => (
          <li key={`${localDate}-${name}-${message}`}>
            {localDate} · {name}. {message}
          </li>
        ))}
      </ul>
    </details>
  );
}
