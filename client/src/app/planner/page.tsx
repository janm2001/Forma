import Link from "next/link";
import { PageHeading } from "../page-heading";
import { pages } from "../pages";
import styles from "./page.module.css";

export const metadata = { title: pages.planner.title };

export default function PlannerPage() {
  return (
    <>
      <PageHeading page={pages.planner} />
      <p className={styles.note}>
        Your plan will be calculated here from the principles you turn on.{" "}
        <Link href={pages.principles.href}>Set your principles</Link>
      </p>
    </>
  );
}
