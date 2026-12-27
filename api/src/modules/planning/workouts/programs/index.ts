import type { PlannedRace } from "@forma/contracts";
import type { Program } from "../workout";
import { program3k } from "./3k";
import { program5k } from "./5k";
import { program10k } from "./10k";
import { program1500m } from "./1500m";
import { programHalf } from "./half";

/** The workouts of every phase, for each race a plan can be built for. */
export const programs: Record<PlannedRace, Program> = {
  "1500m": program1500m,
  "3k": program3k,
  "5k": program5k,
  "10k": program10k,
  half: programHalf,
};
