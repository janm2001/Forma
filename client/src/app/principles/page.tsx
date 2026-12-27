import { Principles } from "@/features/principles";
import { PageHeading } from "@/shared/components/layout/page-heading";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: pages.principles.title };

export default async function PrinciplesPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const { item } = await searchParams;
  return (
    <>
      <PageHeading page={pages.principles} />
      <Principles item={typeof item === "string" ? item : undefined} />
    </>
  );
}
