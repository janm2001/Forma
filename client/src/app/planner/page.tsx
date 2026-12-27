import { Planner } from "@/features/planner";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.planner.title };

export default function PlannerPage() {
  return <Planner heading={<PageHeading page={pages.planner} compact />} />;
}
