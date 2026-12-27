import { Planner } from "@/features/planner";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.planner.title };

export default function PlannerPage() {
  return <Planner heading={<PageHeading page={pages.planner} compact />} />;
}
