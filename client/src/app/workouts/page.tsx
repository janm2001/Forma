import { libraryRangeSchema } from "@forma/contracts";
import { ActivityEditor, History, WorkoutLibrary } from "@/features/library";
import { WorkoutEditor } from "@/features/workouts";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.workouts.title };

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const read = (key: string) => {
    const value = query[key];
    return typeof value === "string" ? value : undefined;
  };
  const session = read("session");
  const activity = read("activity");
  const variation = read("variation");
  if (session || read("view") === "create") {
    const text = read("text")?.slice(0, 1500);
    return (
      <>
        <PageHeading page={pages.workouts} compact />
        <WorkoutEditor
          key={session ?? text}
          sessionId={session}
          initialText={text}
          initialName={read("name")?.slice(0, 120) || undefined}
        />
      </>
    );
  }
  if (activity) return <ActivityEditor key={activity} id={activity} />;
  if (variation) {
    const metric = read("metric");
    return (
      <History
        variation={variation}
        metric={metric === "heart" || metric === "effort" ? metric : "pace"}
        range={libraryRangeSchema.catch("all").parse(read("range"))}
        partials={read("partials") === "1"}
      />
    );
  }
  return (
    <>
      <PageHeading page={pages.workouts} compact />
      <WorkoutLibrary tab={read("tab")} year={/^\d{4}$/.exec(read("year") ?? "")?.[0]} />
    </>
  );
}
