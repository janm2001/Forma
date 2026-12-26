import { WorkoutEditor } from "@/features/workouts/workout-editor";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.workouts.title };

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { session } = await searchParams;
  return (
    <>
      <PageHeading page={pages.workouts} compact />
      <WorkoutEditor key={session} sessionId={session} />
    </>
  );
}
