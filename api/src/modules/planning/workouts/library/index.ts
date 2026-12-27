import type { PlannedRace } from "@forma/contracts";
import type { Library } from "../workout";
import { library3k } from "./3k";
import { library5k } from "./5k";
import { library1500m } from "./1500m";
import { libraryHalf } from "./half";

/** Researched workouts next to the ones a plan uses. The 10K has them in its program. */
export const libraries: Partial<Record<PlannedRace, Library>> = {
  "1500m": library1500m,
  "3k": library3k,
  "5k": library5k,
  half: libraryHalf,
};
