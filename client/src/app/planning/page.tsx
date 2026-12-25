import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.planning.title };

export default function PlanningPage() {
  return <PageHeading page={pages.planning} />;
}
