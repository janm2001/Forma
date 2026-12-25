import { PageHeading } from "./page-heading";
import { pages } from "./pages";

export const metadata = { title: `${pages.overview.title} · Forma` };

export default function OverviewPage() {
  return <PageHeading page={pages.overview} />;
}
