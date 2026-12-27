import { Settings } from "@/features/settings";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.settings.title };

export default function SettingsPage() {
  return (
    <>
      <PageHeading page={pages.settings} compact />
      <Settings />
    </>
  );
}
