import { useController } from "react-hook-form";
import type { PrincipleControl } from "../../schemas/principle-form";
import styles from "../principles.module.css";

/** Titles stay on one line, however long they wrap. */
export function TitleField({ control }: { control: PrincipleControl }) {
  const { field } = useController({ control, name: "title" });
  return (
    <textarea
      {...field}
      className={styles.title}
      aria-label="Title"
      rows={1}
      maxLength={120}
      placeholder="New principle"
      onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      onChange={(event) => field.onChange(event.target.value.replace(/\s*\n\s*/g, " "))}
    />
  );
}
