"use client";

// The styles that several areas share load first, so an area can change them.
import "./overview.module.css";

import { GapWarning, MissedWorkouts } from "@/features/planner";
import { useSync } from "@/shared/hooks/use-sync";
import type { PeriodKey } from "../utils/format";
import { ActivityLog } from "./activity-log/activity-log";
import { Agenda } from "./agenda/agenda";
import { FitnessChart } from "./fitness/fitness-chart";
import { OverviewHeading } from "./heading/overview-heading";
import { OverviewStrip } from "./heading/overview-strip";
import { SyncNotice } from "./heading/sync-notice";
import styles from "./overview.module.css";
import { PeriodSummary } from "./summary/period-summary";

/** Today, this week and this month. With a period, every activity in it. */
export function Overview({ period, sport }: { period?: PeriodKey; sport?: string }) {
  const { date, overview, fitness } = useSync();
  const { data } = overview;
  return (
    <div className={styles.dashboard} id="journal">
      <OverviewHeading date={date} period={period} />
      <OverviewStrip month={data?.month} period={period} />
      <SyncNotice query={overview} />
      {!!data?.restricted && (
        <p className={styles.warning}>
          Intervals.icu withheld details for {data.restricted} activities in this period. Totals may
          be incomplete.
        </p>
      )}
      {period ? (
        data && <ActivityLog period={period} data={data[period]} sport={sport} />
      ) : (
        <>
          <MissedWorkouts />
          <GapWarning />
          <Agenda week={data?.week} />
          {data && (
            <div className={styles.summaries}>
              <PeriodSummary weekly period={data.week} />
              <PeriodSummary period={data.month} />
            </div>
          )}
          <section className={styles.wellness}>
            <div className={styles.row}>
              <h2>Fitness, fatigue &amp; form</h2>
              <span>90 days</span>
            </div>
            <SyncNotice query={fitness} />
            {fitness.data && <FitnessChart days={fitness.data.days} />}
          </section>
        </>
      )}
    </div>
  );
}
