import { Connections, readHealth } from "@/features/connections";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.connections.title };

export default async function ConnectionsPage() {
  const health = await readHealth();
  return (
    <>
      <PageHeading page={pages.connections} compact />
      <Connections health={health} />
    </>
  );
}
