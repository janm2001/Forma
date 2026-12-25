import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.calendar.title };

export default function CalendarPage() {
  return <PageHeading page={pages.calendar} />;
}
