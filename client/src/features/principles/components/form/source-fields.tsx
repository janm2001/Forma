import { principleSourceSchema } from "@forma/contracts";
import type { PrincipleFormState } from "../../schemas/principle-form";
import { sourceLabels } from "../../utils/labels";
import shared from "../principles.module.css";
import styles from "./form.module.css";

/** Whose idea it is, and where to read about it. */
export function SourceFields({
  form: { register, watch, formState },
}: {
  form: PrincipleFormState;
}) {
  const url = watch("link").trim();
  const isWrong = !!formState.errors.link;
  return (
    <div className={styles.source}>
      <label>
        <span className={shared.mono}>From</span>
        <select {...register("source")}>
          {principleSourceSchema.options.map((option) => (
            <option key={option} value={option}>
              {sourceLabels[option]}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={shared.mono}>Link</span>
        <input
          {...register("link")}
          type="url"
          maxLength={500}
          placeholder="Optional"
          aria-invalid={isWrong}
        />
      </label>
      {url && !isWrong && (
        <a className={styles.read} href={url} target="_blank" rel="noreferrer">
          Read source ↗
        </a>
      )}
    </div>
  );
}
