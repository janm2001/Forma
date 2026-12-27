"use client";

import type { Period } from "@forma/contracts";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { plannedToday, usePlans } from "@/features/planner";
import { SyncIndicator, useSync } from "@/shared/sync";
import { ActivityLink, ActivityLog, type PeriodKey } from "./activity-log";
import { Today, Week } from "./agenda";
import { FitnessChart } from "./fitness-chart";
import { duration, number, shortDate, sportColor, volume } from "./format";
import styles from "./overview.module.css";

function Durations({ period, weekly }: { period: Period; weekly: boolean }) {
  return (
    <div className={styles.chart}>
      <ResponsiveContainer width="100%" height={145}>
        <BarChart
          data={period.days}
          title="Daily training time by sport"
          margin={{ left: 0, right: 4, top: 8 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={10}
            tickFormatter={(date: string) =>
              weekly
                ? new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short" })
                : String(Number(date.slice(-2)))
            }
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={46}
            tickCount={4}
            tickFormatter={(seconds: number) => `${Math.round(seconds / 60)}m`}
          />
          <Tooltip
            cursor={{ fill: "var(--line)" }}
            isAnimationActive={false}
            filterNull={false}
            content={({ label, active }) => {
              const day = period.days.find((d) => d.date === label);
              if (!day || !active) return null;
              return (
                <div className={styles.tooltip} role="status">
                  <strong>{shortDate(day.date)}</strong>
                  {period.sports.map(({ sport }, i) => (
                    <div key={sport} className={styles.row}>
                      {sport} <b>{duration(day.durationsS[i] ?? null)}</b>
                    </div>
                  ))}
                </div>
              );
            }}
          />
          {period.sports.map(({ sport }, i) => (
            <Bar
              key={sport}
              name={sport}
              dataKey={`durationsS[${i}]`}
              stackId="duration"
              fill={sportColor(sport)}
              maxBarSize={32}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function PeriodSummary({ period, weekly = false }: { period: Period; weekly?: boolean }) {
  const count = period.activities.length;
  return (
    <section>
      <div className={styles.row}>
        <h2>{weekly ? "Weekly" : "Monthly"} totals</h2>
        <span>Since {shortDate(period.start)}</span>
      </div>
      <dl className={styles.totals}>
        <div>
          <dt>Time</dt>
          <dd>{duration(period.durationS)}</dd>
        </div>
        <div>
          <dt>Activities</dt>
          <dd>{count}</dd>
        </div>
        <div>
          <dt>Load</dt>
          <dd>{number(period.load)}</dd>
        </div>
        <div>
          <dt>Gain</dt>
          <dd>
            {number(period.elevationM)}
            {period.elevationM !== null && " m"}
          </dd>
        </div>
      </dl>
      {count === 0 ? (
        <p>No completed activities.</p>
      ) : (
        <>
          <Durations period={period} weekly={weekly} />
          {period.sports.map((sport) => (
            <div className={styles.sport} key={sport.sport}>
              <strong>
                <i style={{ background: sportColor(sport.sport) }} />
                {sport.sport}
              </strong>
              <span>{volume(sport)}</span>
              <b>{duration(sport.durationS)}</b>
            </div>
          ))}
          {period.incomplete && (
            <p className={styles.note}>
              Some measurements are missing. Totals include available values only.
            </p>
          )}
          <div className={styles.foot}>
            <ActivityLink period={weekly ? "week" : "month"} count={count} />
          </div>
        </>
      )}
    </section>
  );
}

function SyncNotice({
  query,
}: {
  query: ReturnType<typeof useSync>["overview" | "today" | "fitness"];
}) {
  const message = query.isPaused ? "Waiting for a connection." : query.error?.message;
  if (message)
    return (
      <p className={styles.warning}>
        {message} {query.data && "Showing the last available data."}
      </p>
    );
  if (!query.data) return <p>Loading…</p>;
  return null;
}

export function Overview({ period, sport }: { period?: PeriodKey; sport?: string }) {
  const { date, today, overview, fitness } = useSync();
  const plans = usePlans();
  // A workout from the plan leaves this list once it is sent.
  const sent = today.data?.sessions?.map(({ workout }) => workout.rawText) ?? [];
  const planned = plans.data?.localDate === date ? plannedToday(plans.data) : [];
  const data = overview.data;
  const weekday =
    date && new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long" });
  const month =
    date && new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", month: "long" });
  return (
    <div className={styles.dashboard} id="journal">
      <header className={styles.hero}>
        <div>
          <div className={styles.kicker}>
            Training journal <span>/</span> {date.slice(0, 4)}
          </div>
          <h1>
            {period ? (
              <>
                {period === "week" ? "Weekly" : month} <span>activities</span>
              </>
            ) : (
              <>
                {weekday}
                <b>,</b> <span>{date && shortDate(date)}</span>
              </>
            )}
          </h1>
        </div>
        <SyncIndicator compact />
      </header>
      <div className={styles.strip}>
        {period ? (
          <>
            <Link href="/#journal">← Overview</Link>
            <Link
              href={period === "month" ? "/?activities=week#journal" : "/?activities=month#journal"}
            >
              This {period === "month" ? "week" : "month"} →
            </Link>
          </>
        ) : (
          <>
            <span className={styles.mono}>This month</span>
            {data && (
              <>
                <code>
                  <b>›</b> {duration(data.month.durationS)}{" "}
                  <span>· Load {number(data.month.load)}</span>
                </code>
                <ActivityLink period="month" count={data.month.activities.length} />
              </>
            )}
          </>
        )}
      </div>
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
          <div className={styles.agenda}>
            <div>{data && <Week week={data.week} date={date} plans={today.data?.workouts} />}</div>
            <div>
              <SyncNotice query={today} />
              <Today
                plans={today.data?.workouts}
                planned={planned.filter(({ resolvedText }) => !sent.includes(resolvedText))}
                completed={data?.week.activities.filter((item) => item.startLocal.startsWith(date))}
              />
            </div>
          </div>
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
