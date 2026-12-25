# Forma

Private training journal for one runner. This first increment sets up the local workspace and lets you check access to your Intervals.icu profile. No workouts are published, no activity data is saved and no Garmin key is required.

## Run locally

Use Node.js 24 LTS with npm. Open a terminal in the extracted Forma folder beside this README. Run everything from here.

1. Run `npm ci` once. The root lockfile covers all three workspaces.
2. For the optional Intervals.icu check, copy `api/.env.example` to `api/.env`. Leave an existing file in place. On macOS or Linux use `cp -n api/.env.example api/.env`. On Windows PowerShell use `if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }`.
3. In a local editor, fill in `INTERVALS_API_KEY=` with the personal key from [Intervals.icu settings](https://intervals.icu/settings). Keep this file private. Never put the key in client code or a chat message.
4. Start both apps with `npm run dev`. Wait for Nest to finish starting. Open [Connections](http://127.0.0.1:3000/connections) and select **Check connection**. Stop with Ctrl+C. Restart after editing the environment file.

The apps also start without an environment file. A missing key displays setup instructions. An **Online** indicator checks the local API only. **Profile access verified** means that Intervals.icu returned a recognizable athlete profile. Calendar writing and watch sync need separate verification later.

## How it works

| Location                        | Responsibility                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------- |
| client                          | Next.js App Router, CSS Modules, local Forma art and fonts, light and dark modes |
| client/src/features/connections | Server actions call the local API. The client component displays the outcome.    |
| api                             | NestJS on loopback port 3001. Only this process reads the personal key.          |
| packages/contracts              | Shared Zod response schemas and inferred TypeScript types                        |
| compose.yaml                    | Optional local PostgreSQL 17 service                                             |
| AGENTS.md                       | Engineering conventions and proposed future data model                           |

Opening Connections reads [local health](http://127.0.0.1:3001/api/health). The button invokes a Next server action, then a local POST to `/api/intervals/check`. With a key configured, Nest makes one read-only GET to `https://intervals.icu/api/v1/athlete/0` and returns only a status. No profile details or keys are stored in the browser. See the [API guide](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/1) and [endpoint reference](https://intervals.icu/api-docs.html).

Keep both services on this computer. There is no login yet. Public hosting or LAN exposure needs authentication first. The responsive layout can be inspected with browser device emulation.

## Optional local database

Skip this for the connection check. If you have Docker Compose, set a private random value for `FORMA_DB_PASSWORD` in `api/.env`. From the project root run `npm run db:up`. For desktop pgAdmin use host `127.0.0.1`, port `5433`, maintenance database `forma_dev`, user `forma` and the password you set. Verify using `SELECT current_database(), current_user;`. Stop with `npm run db:stop`.

The named volume persists between starts. Changing an environment variable won't rotate an existing database password. No ORM, models or migrations have been added. Review the model proposals before wiring the API to PostgreSQL.

## Development

- `npm run lint` runs Biome.
- `npm run typecheck` builds shared contracts and checks TypeScript.
- `npm run build` builds contracts, API and client in order.
- `npm start` runs the built apps locally. Stop the development servers first.

If the API is offline, check whether another process is using port 3001. If Intervals.icu denies access, check the key and restart. If rate limited, wait before checking again.

The next proposed feature is a workout preview for `15min WU, 6x1km @5k pace ‘2 min jog, 10 CD`. Confirm the pace and five recoveries before adding calendar publishing.
