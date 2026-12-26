# Forma

Private training journal for one runner. Preview today’s running workout locally. Optionally read running settings, planned workouts and Garmin connection status from Intervals.icu. Only an explicit send or update saves the reviewed prescription and contacts the Intervals.icu calendar for writing.

## Run locally

Use Node.js 24 LTS with npm. Open a terminal in the extracted Forma folder beside this README. Run everything from here.

1. Run `npm ci` once. The root lockfile covers all three workspaces.
2. For the optional Intervals.icu check, copy `api/.env.example` to `api/.env`. Leave an existing file in place. On macOS or Linux use `cp -n api/.env.example api/.env`. On Windows PowerShell use `if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }`.
3. In a local editor, fill in `INTERVALS_API_KEY=` with the personal key from [Intervals.icu settings](https://intervals.icu/settings). Keep this file private. Never put the key in client code or a chat message.
4. Start both apps with `npm run dev`. Wait for Nest to finish starting. Open [Connections](http://127.0.0.1:3000/connections) and select **Check connection**. Stop with Ctrl+C. Restart after editing the environment file.

The apps also start without an environment file. A missing key displays setup instructions. An **Online** indicator checks the local API only. **Profile access verified** means that Intervals.icu returned a recognizable athlete profile. A profile check does not verify calendar writes or watch delivery.

## Preview a workout

Open [Workouts](http://127.0.0.1:3000/workouts). Pick an example or type steps separated by commas or new lines. Pace edits apply to the current editor session and reset on reload. No database or Intervals.icu key is needed.

| Example | What to check |
| --- | --- |
| `15min WU, 6x1km @5k pace ‘2 min jog, 10 CD` | Enter your 5K pace in minutes and seconds per kilometre. Review shows a 15-minute warm-up, six kilometres of work, five two-minute jogs and a 10-minute cool-down. |
| `10x1km @3:20/km 60s jog` | Editing the fixed pace changes the typed instruction. |
| `8x3min @threshold 1min recovery` | Enter threshold manually or select **Refresh** to read the running profile. |
| `4x2km @10k pace 3min jog` | Enter the 10K target separately. Threshold never supplies a race pace. |
| `45min easy` | No pace required. |

Use `@half marathon`, `@marathon` or a running zone such as `@Z2` in a repeat group. Zones require a refreshed running threshold and zone boundaries. Bare warm-up and cool-down numbers mean minutes. Append `after last` to a recovery to include it after the final rep. The chart shows step order and roles. Its widths do not measure elapsed time.

**Review workout** checks today’s calendar and opens the expanded [Intervals.icu workout text](https://forum.intervals.icu/t/specify-workouts-using-absolute-pace/115846). Unknown instructions and missing paces block review. Selecting **Refresh** reads the athlete name, running settings, today’s planned workouts in Europe/Zagreb and Garmin Training and upload settings. An existing run prompts a duplicate check. A missing calendar is shown separately from an empty day. Upload settings alone cannot confirm delivery.

### Publish or update today’s run

1. Select **Refresh** to read the current Intervals.icu profile, Garmin settings, calendar and saved sessions. Check the athlete name. Connect Garmin Training and enable planned workout uploads in [Intervals.icu settings](https://intervals.icu/settings). Include running if upload filters are active.
2. Select **Review workout**. Check the steps, targets, recoveries and calendar. Expand **Intervals.icu steps** to inspect the exact text. Only select **Send today** if you want to post this workout. **Send additional run** creates a separate entry if another run exists. Identical translated steps for the same athlete and day reuse the existing session.
3. **Posted to Intervals.icu** confirms the provider event. Check Garmin Connect separately, then sync the Forerunner 265 and check the date, steps and targets on the watch. Forma can show reported Garmin upload errors. It has no positive device telemetry.
4. To change a run after reloading the page, select **Refresh**, then **Load** under **Today in Forma**. Edit and review, then select **Update on Intervals.icu**. Forma checks the saved revision and updates the same event. If someone moved or changed that event, check the provider calendar before proceeding.
5. For a lost response, use **Check again**. After a reload, refresh and load the saved attempt. **Confirm existing event** records a matching event locally without another upload. A retry uses the same UID. Never manually add a second copy while the first attempt is unresolved.

### Add a reviewed workout manually

Expand **Intervals.icu steps**, then select **Copy workout** and **Open calendar**. Check any existing runs before adding a Run for today in Intervals.icu. Paste the copied steps into the description and check the structured preview. Saving may trigger Garmin synchronization. Return to Forma and choose **Check again** to look for matching text and reported Garmin upload errors. A match confirms a calendar entry only. Check Garmin Connect and the watch separately.

## How it works

| Location                        | Responsibility                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------- |
| client                          | Next.js App Router, CSS Modules, local Forma art and fonts, light and dark modes |
| client/src/features/connections | Server actions call the local API. The client component displays the outcome.    |
| client/src/features/workouts    | Editor, preview chart, pace inputs, review and manual refresh                   |
| api/src/modules/workouts        | Deterministic parsing, pace resolution, totals and Intervals.icu text          |
| api                             | NestJS on loopback port 3001. Only this process reads the personal key.          |
| packages/contracts              | Shared Zod response schemas and inferred TypeScript types                        |
| compose.yaml                    | Optional local PostgreSQL 17 service                                             |
| AGENTS.md                       | Engineering conventions and proposed future data model                           |

Opening Connections reads [local health](http://127.0.0.1:3001/api/health). The button invokes a Next server action, then a local POST to `/api/intervals/check`. With a key configured, Nest makes one read-only GET to `https://intervals.icu/api/v1/athlete/0` and returns only a status. No profile details or keys are stored in the browser. See the [API guide](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/1) and [endpoint reference](https://intervals.icu/api-docs.html).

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

- `POST /api/workouts/preview` accepts `{"rawText":"6x1km @5k pace 2min jog","pacesSPerKm":{"5k":195}}`. Optional `zones` accepts `thresholdSPerKm` and ascending `upperPercent` values. The response includes original text, a versioned definition, totals by role, warnings with zero-based offsets and `intervalsText` when valid. The Next route forwards only the validated preview request to Nest. Typing never contacts a provider.
- `POST /api/workouts/review` requires `X-Forma-Action: review`. It validates the local date, recalculates the preview, checks the current zone settings, and compares the text against scheduled runs. Only Nest reads remote descriptions. Differences in whitespace and case are ignored. Modified descriptions can appear as other runs. This endpoint makes no provider writes.
- `POST /api/intervals/refresh` requires `X-Forma-Action: refresh`. Nest reads the athlete, filtered events and connections over GET. It converts [threshold speed](https://forum.intervals.icu/t/not-a-bug-run-threshold-pace-units/123710) and [zone percentages](https://forum.intervals.icu/t/server-side-data-model-for-scripts/25781/16) to running pace. Credentials stay in the API process.
- `POST /api/workouts/today` uses the refresh header and also returns the current athlete’s saved sessions for today.
- `POST /api/workouts/send` requires `X-Forma-Action: send`, the reviewed input, a server-issued review token and explicit approval. Changes to the account, selected session, calendar or prescription invalidate approval. Restarting the API requires a new review.

### Persistence and rollback

The migration adds Athlete, PlannedSession and WorkoutDelivery. The API snapshots each prescription, retains prior revisions, and claims attempts in a short transaction. Requests to Intervals.icu run outside transactions. Creation uses a stable UID with `upsertOnUid=true`. Updates require a matching UID and remote event ID. The calendar date uses Europe/Zagreb. An identical translated prescription on the same day is treated as a duplicate.

To roll back application code, stop sending first and preserve the tables. Dropping them loses revision and retry evidence while leaving remote events in place. Back up the database and reconcile identifiers before resuming.
