# Forma

Private training journal for one runner. Preview today’s running workout locally. With Intervals.icu configured, Forma automatically reads running settings, planned workouts, Garmin connection status, completed activities and wellness data. Only an explicit send or update saves the reviewed prescription and contacts the Intervals.icu calendar for writing.

## Run locally

Use Node.js 24 LTS with npm. Open a terminal in the extracted Forma folder beside this README. Run everything from here.

1. Run `npm ci` once. The root lockfile covers all three workspaces.
2. For the optional Intervals.icu check, copy `api/.env.example` to `api/.env`. Leave an existing file in place. On macOS or Linux use `cp -n api/.env.example api/.env`. On Windows PowerShell use `if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }`.
3. In a local editor, fill in `INTERVALS_API_KEY=` with the personal key from [Intervals.icu settings](https://intervals.icu/settings). Keep this file private. Never put the key in client code or a chat message.
4. Start both apps with `npm run dev`. Wait for Nest to finish starting. Open [Overview](http://127.0.0.1:3000/). Use [Connections](http://127.0.0.1:3000/connections), the link icon beside the theme switch, to troubleshoot access. Stop with Ctrl+C. Restart after editing the environment file.

The apps also start without an environment file. A missing key displays setup instructions. An **Online** indicator checks the local API only. **Profile access verified** means that Intervals.icu returned a recognizable athlete profile. A profile check does not verify calendar writes or watch delivery.

## Overview and sync

The server keeps the key in `api/.env`. TanStack Query keeps data in memory across pages. Forma syncs on open, every five minutes, when you return to stale data (one minute), on reconnect, at midnight in Zagreb and after a confirmed send. **Refresh** starts a manual read. A failed section can show its last available data while the other sections update.

- **Today** separates planned workouts from completed activities. **Edit workout** opens the linked Forma session. A matching description alone cannot authorize an edit.
- **This week** starts Monday. **This month** starts on the first. Both end today. All sports contribute to time, activity count, gain and load. Time uses moving time, falling back to elapsed time when missing. Choose **View activities** to open the full-width journal, newest first. Filter by sport or switch between this week and this month. The bars show daily time by sport.
- **Fitness, fatigue & form** covers 90 days through today. The API reads CTL and ATL from Intervals.icu wellness, subtracts ATL from CTL for form and uses ATL load for the bars. The tooltip also gives CTL load when it differs. Select a metric to toggle it, then use touch or the arrow keys to inspect dates. Missing values appear as gaps or dashes.

## Preview a workout

Open [Create workout](http://127.0.0.1:3000/workouts?view=create), or type into **Quick entry** at the top of Workouts. Pick an example or type steps separated by commas or new lines. The suggested name follows the main set until you type a custom name. **Use suggestion** restores automatic naming. Review requires a non-empty name. Unsaved edits survive background sync and reset on reload. No database or Intervals.icu key is needed.

| Example | What to check |
| --- | --- |
| `15min WU, 6x1km @5k pace ‘2 min jog, 10 CD` | Enter your 5K pace in minutes and seconds per kilometre. Review shows a 15-minute warm-up, six kilometres of work, five two-minute jogs and a 10-minute cool-down. |
| `10x1km @3:20/km 60s jog` | Editing the fixed pace changes the typed instruction. |
| `8x3min @threshold 1min recovery` | Use the synced running threshold or enter a pace manually. |
| `4x2km @10k pace 3min jog` | Enter the 10K target separately. Threshold never supplies a race pace. |
| `10x2min on 1min off` | Fartlek with nine recoveries between reps. |
| `45min easy` | Easy Run. Timed easy running of at least 90 minutes suggests Long Run. |

Use `@half marathon`, `@marathon` or a running zone such as `@Z2` in a repeat group. Zones require a refreshed running threshold and zone boundaries. Bare warm-up and cool-down numbers mean minutes. Append `after last` to a recovery to include it after the final rep. The chart shows step order and roles. Its widths do not measure elapsed time.

**Review workout** checks today’s calendar and opens the expanded [Intervals.icu workout text](https://forum.intervals.icu/t/specify-workouts-using-absolute-pace/115846). Unknown instructions and missing paces block review. Selecting **Refresh** reads the athlete name, running settings, today’s planned workouts in Europe/Zagreb and Garmin Training and upload settings. An existing run prompts a duplicate check. A missing calendar is shown separately from an empty day. Upload settings alone cannot confirm delivery.

### Publish or update today’s run

1. Check the synced athlete name, calendar and saved sessions. Connect Garmin Training and enable planned workout uploads in [Intervals.icu settings](https://intervals.icu/settings). Include running if upload filters are active.
2. Select **Review workout**. Check the steps, targets, recoveries and calendar. Expand **Intervals.icu steps** to inspect the exact text. Only select **Send today** if you want to post this workout. **Send additional run** creates a separate entry if another run exists. Identical translated steps for the same athlete and day reuse the existing session.
3. **Posted to Intervals.icu** confirms the provider event. Check Garmin Connect separately, then sync the Forerunner 265 and check the date, steps and targets on the watch. Forma can show reported Garmin upload errors. It has no positive device telemetry.
4. To change a run after reloading the page, select **Load** under **Today in Forma**. Edit the name or instructions and review, then select **Update on Intervals.icu**. Forma checks the saved revision and updates the same event. If someone moved or changed that event, check the provider calendar before proceeding.
5. For a lost response, use **Check again**. After a reload, refresh and load the saved attempt. **Confirm existing event** records a matching event locally without another upload. A retry uses the same UID. Never manually add a second copy while the first attempt is unresolved.

### Add a reviewed workout manually

Expand **Intervals.icu steps**, then select **Copy workout** and **Open calendar**. Check any existing runs before adding a Run for today in Intervals.icu. Paste the copied steps into the description and check the structured preview. Saving may trigger Garmin synchronization. Return to Forma and choose **Check again** to look for matching text and reported Garmin upload errors. A match confirms a calendar entry only. Check Garmin Connect and the watch separately.

## Workout library

Set `GARMIN_API_KEY` in `api/.env` to your [Garmin Connect Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) key, run `npm run migrate -w api`, and restart Forma. **Connections** checks access. **Import runs** in [Workouts](http://127.0.0.1:3000/workouts) reads the last 90 days in Europe/Zagreb. Forma never writes to Garmin.

- Repeat imports skip complete runs and retry runs that only have a summary. Your edits are kept. Older runs stay stored when the 90-day window moves on.
- The watch file supplies laps, the prescribed reps and your RPE. It does not say whether reps were meant as threshold or race pace. **Needs review** asks for that once per variation.
- Reviewed workouts are grouped by effort and rep length. The number of reps and the recovery do not matter. A distance counts as time at 3:20/km: 45 s, 1 min and 400 m go together, then 3 min with 1 km, 5 to 8 min with 2 km, and 10 min with 3 km. Anything longer is its own group. 30 s reps stay apart from 1 min. Workouts that need review are listed one by one.
- Strides after an easy run, warm-up, recovery and cool-down come from the laps. Only the main set counts toward pace and heart rate. A session with fewer completed reps than the watch prescribed counts as partial. A rep counts as completed from 95% of its length.
- A session with reps opens with a pace graph. Each bar is a lap: width is time and height is average pace. Reps are red, the warm-up and cool-down are gray, recoveries are light gray, and the dashed line is the average rep pace. Hover, tap or use the arrow keys to read each bar. The full list of reps expands below it.
- Open a session to edit its name, effort, surface, RPE and notes. These changes stay in Forma. The Personal API is read-only, so nothing is sent to Garmin Connect.

## Coaching principles

Run `npm run migrate -w api`, restart Forma and open [Principles](http://127.0.0.1:3000/principles). It is a journal of what you want in your training. The planner is not built yet. It will calculate plans from the principles that are on, without AI.

- Write the principle in your own words. Then choose the races it is for, what it decides, and the answer for the General, Race supportive and Race specific phases.
- A principle can decide a type of training (leave out, include or days a week), weekly mileage as a percent of your highest week, easy days between workouts, the length of each phase, or the workouts to use. Workouts use the same shorthand as Create workout, one per line.
- **Draft** principles stay out of plans. **Turn on** needs at least one race and one phase. A principle that decides nothing is kept as a **Note**.
- **Disagrees with** lists principles that give another answer for the same race and phase. A plan can only follow one of them. Lists of workouts never disagree.
- **From** and **Link** record where the idea comes from.

## How it works

| Location                        | Responsibility                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------- |
| client                          | Next.js App Router, CSS Modules, local Forma art and fonts, light and dark modes |
| client/src/features/connections | Local health and shared sync status.    |
| client/src/features/workouts    | Editor, suggested names, preview chart, pace inputs and review                   |
| client/src/features/library | Workout library, session history charts and run editor |
| client/src/features/principles | Principles journal and rule editor |
| client/src/features/overview | Today, activity summaries and interactive Recharts graphs |
| client/src/shared/sync.tsx | App-wide query cache, refresh and Zagreb date change |
| api/src/modules/intervals | Provider access, multisport aggregation and wellness history |
| api/src/modules/workouts        | Deterministic parsing, pace resolution, totals and Intervals.icu text          |
| api/src/modules/garmin | Read-only Garmin access, FIT decoding and import |
| api/src/modules/activities | Imported runs, rep interpretation, variations and edits |
| api/src/modules/planning | Coaching principles, completeness checks and disagreements |
| api                             | NestJS on loopback port 3001. Only this process reads the personal key.          |
| packages/contracts              | Shared Zod response schemas and inferred TypeScript types                        |
| compose.yaml                    | Optional local PostgreSQL 17 service                                             |
| AGENTS.md                       | Engineering conventions and proposed future data model                           |

Opening Connections reads [local health](http://127.0.0.1:3001/api/health). Next routes under `/api/sync` validate the three independent read responses from Nest. Browser storage holds no provider credentials. See the [API guide](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/1) and [endpoint reference](https://intervals.icu/api-docs.html).

Keep both services on this computer. There is no login yet. Public hosting or LAN exposure needs authentication first. The responsive layout can be inspected with browser device emulation.

## Local database for publishing

The current Mac uses a dedicated PostgreSQL 15 cluster in `~/Library/Application Support/Forma/pg15`, on loopback port 5433. It uses Postgres.app binaries. Its private `DATABASE_URL` is in the ignored `api/.env`. After a reboot, run `npm run db:mac:start` before starting Forma. Stop it with `npm run db:mac:stop`. The app uses the database owner role `forma` in `forma_dev`. Keep the same database to retain delivery identifiers.

On another machine, create a private PostgreSQL database or use the supplied Docker Compose service. For Docker, set `FORMA_DB_PASSWORD` in `api/.env`, run `npm run db:up`, and set `DATABASE_URL` to `postgresql://forma:<URL-encoded-password>@127.0.0.1:5433/forma_dev`. Use `npm run db:stop` to stop the Docker service. Only one database can use that port.

Run `npm run migrate -w api` to deploy reviewed migrations to the configured database. The development, typecheck and build commands generate Prisma Client without applying migrations. A missing database disables publishing while preview and profile checks remain available.

## Development

- `npm run lint` runs Biome.
- `npm run typecheck` builds shared contracts and checks TypeScript.
- `npm run build` builds contracts, API and client in order.
- `npm start` runs the built apps locally. Stop the development servers first.

If the API is offline, check whether another process is using port 3001. If Intervals.icu denies access, check the key and restart. If rate limited, wait before checking again.

## API and delivery boundary

- `POST /api/workouts/preview` accepts `{"rawText":"6x1km @5k pace 2min jog","pacesSPerKm":{"5k":195}}`. Optional `zones` accepts `thresholdSPerKm` and ascending `upperPercent` values. The response includes a suggested name, original text, a versioned definition, totals by role, warnings with zero-based offsets and `intervalsText` when valid. The Next route forwards only the validated preview request to Nest. Typing never contacts a provider.
- `POST /api/workouts/review` requires `X-Forma-Action: review`. It validates the chosen name and local date, recalculates the preview, checks the current zone settings, and compares the text against scheduled runs. Nest compares descriptions and identifiers. Differences in whitespace and case are ignored. Modified descriptions can appear as other runs. This endpoint makes no provider writes.
- `POST /api/intervals/refresh` requires `X-Forma-Action: refresh`. Nest reads the athlete, filtered events and connections over GET. It converts [threshold speed](https://forum.intervals.icu/t/not-a-bug-run-threshold-pace-units/123710) and [zone percentages](https://forum.intervals.icu/t/server-side-data-model-for-scripts/25781/16) to running pace. Credentials stay in the API process.
- `POST /api/workouts/today` uses the refresh header and also returns today's workout steps or descriptions and the current athlete’s saved sessions.
- `GET /api/intervals/overview` and `GET /api/intervals/fitness` require `X-Forma-Action: refresh`. Both read from Intervals.icu without storing activities or wellness records locally.
- `POST /api/workouts/send` requires `X-Forma-Action: send`, the reviewed input, a server-issued review token and explicit approval. Changes to the account, selected session, calendar or prescription invalidate approval. Restarting the API requires a new review.

- `POST /api/garmin/check` and `POST /api/garmin/import` require `X-Forma-Action` set to `check` or `import`. Both only read from Garmin.
- `GET /api/activities?range=recent|all` and `GET /api/activities/:id` require the refresh header. `PUT /api/activities/:id` and `POST /api/activities/intent` require `edit` and the current revision.
- `GET /api/planning/principles` requires the refresh header. `PUT` and `DELETE /api/planning/principles/:key` require `edit`. The key is a UUID made by the client. A save needs the current revision, or 0 for a new principle.

### Persistence and rollback

The principles migration only adds the CoachingPrinciple table. Dropping it loses your principles, which are stored nowhere else.

The Garmin migration only adds tables. Dropping them loses your notes and other edits. The runs themselves can be imported again while they are within 90 days.

The migration adds Athlete, PlannedSession and WorkoutDelivery. The API snapshots each prescription, retains prior revisions, and claims attempts in a short transaction. Requests to Intervals.icu run outside transactions. Creation supplies the stable Forma identifier as both `uid` and `external_id` with `upsertOnUid=true`. Updates require a matching external identifier (UID for legacy records) and remote event ID. A conflicting identifier blocks automatic reconciliation. The name lives in the prescription JSON and participates in the approval and revision checks. The calendar date uses Europe/Zagreb. An identical translated prescription on the same day is treated as a duplicate.

To roll back application code, stop sending first and preserve the tables. Dropping them loses revision and retry evidence while leaving remote events in place. Back up the database and reconcile identifiers before resuming.
