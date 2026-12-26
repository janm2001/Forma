import { WorkoutEditor } from "@/features/workouts/workout-editor";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.workouts.title };

export default function WorkoutsPage() {
  return (
    <>
      <PageHeading page={pages.workouts} compact />
      <WorkoutEditor />
    </>
  );
}
