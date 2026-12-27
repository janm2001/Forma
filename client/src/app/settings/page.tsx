import { SettingsForm } from "@/features/settings";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";

export const metadata = { title: pages.settings.title };

export default function SettingsPage() {
  return (
    <>
      <PageHeading page={pages.settings} compact />
      <SettingsForm />
    </>
  );
}
