"use client";

import type { PaceRace } from "@forma/contracts";
import { TextField } from "./text-field";

/** A race time of the form around it. */
export function TimeField({
  name,
  label,
  required,
}: {
  name: "goalTime" | `times.${PaceRace}`;
  label: string;
  required?: boolean;
}) {
  return (
    <TextField name={name} label={label} required={required} placeholder="m:ss" maxLength={8} />
  );
}
