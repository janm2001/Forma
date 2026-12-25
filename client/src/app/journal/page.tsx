import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.journal.title };

export default function JournalPage() {
  return <PageHeading page={pages.journal} />;
}
