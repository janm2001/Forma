"use client";

import { paceRaceSchema } from "@forma/contracts";
import { paceLabels } from "@/shared/utils/race-time";
import { TimeField } from "./time-field";

/** Times the athlete can run now. One is enough. The form around it keeps them as `times`. */
export function TimesFields() {
  return paceRaceSchema.options.map((race) => (
    <TimeField key={race} name={`times.${race}`} label={paceLabels[race]} />
  ));
}
