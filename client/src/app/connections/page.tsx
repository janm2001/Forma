import { readHealth } from "@/features/connections/api";
import { Connections } from "@/features/connections/connections";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";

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
