import { Blocks } from "@/features/blocks";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.blocks.title };

export default async function BlocksPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const { item } = await searchParams;
  return (
    <>
      <PageHeading page={pages.blocks} compact />
      <Blocks item={typeof item === "string" ? item : undefined} />
    </>
  );
}
