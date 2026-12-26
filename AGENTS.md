# Forma — Project guide

Forma is a private training journal for one runner. Make it easy to prescribe a session, see what actually happened and use that history to plan backward from a race.

**Current scope.** The local workspace has a health endpoint and a manual read-only Intervals.icu profile check. See README.md for commands. All domain models, future libraries and workflows below are proposals. Wait for explicit approval before implementing the next feature or running migrations.

[Stack](#architecture-decision) · [Data model](#the-model) · [Workouts](#workout-language-and-library) · [Planner](#backward-planner) · [Garmin](#garmin-integration) · [Reviews](#journal-blocks-and-later-ai) · [React](#forma-react-review) · [NestJS](#forma-nestjs-review) · [Order](#suggested-delivery-order)

## Working agreement

- Act only on the requested task. A question, review or design discussion grants no permission to scaffold, install, migrate, deploy or publish workouts.
- Phase one uses deterministic rules and calculations. Skip AI, automated tests, test tooling and coverage gates. Add dependencies and tables only when a requested feature needs them.
- Use strict TypeScript and consistent domain names. Keep units in numeric field names. Remove obsolete code within the change.
- Consult Context7 first for version-specific library usage, APIs, code generation and configuration. If needed, use official documentation for the installed version. Verify Garmin permissions against the actual account.
- For code changes, use the affected workspace's existing type check, lint and build scripts. Verify the changed flow manually with sample data. Report checks and gaps. Do not send a real workout during a routine review.

## Architecture decision

Use **one repository, one Next.js web app, one NestJS API and one PostgreSQL database**. Keep the API as a single application organized by feature. All training decisions happen in NestJS. Desktop and phone use the same web app.

| Choice                                        | Reason for Forma                                                                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript, Node.js LTS and npm workspaces    | One language and lockfile across the UI, API and shared contracts. No extra build orchestrator.                                                               |
| Next.js App Router with React                 | File-based routes and layouts for each screen. Add client components where the athlete types, edits the calendar or explores a chart.                     |
| CSS Modules and CSS custom properties         | The existing Forma light and dark palettes, typography and responsive layouts can be reused directly. Add accessible primitives only where needed.            |
| Native fetch and TanStack Query               | A small typed HTTP client plus cache updates for the calendar, workout history and journal after a change.                                                    |
| Zod, with React Hook Form for complex editors | Share request shapes and validation messages. Quick entry can stay a single input. Use a form library for multi-field steps and nested repeats when useful.   |
| NestJS REST API                               | One place for athlete access, parsing, planning, persistence and Garmin credentials. Ordinary JSON endpoints are enough.                                      |
| PostgreSQL with Prisma ORM and migrations     | Foreign keys and unique constraints protect history. Interval rows support SQL analysis. JSONB holds small, ordered workout definitions that vary by session. |
| Garmin FIT JavaScript SDK when import starts  | Decode original activity data with a maintained format reader. Keep Garmin-specific terminology in the integration module.                                    |

Use an ordinary Node runtime for the API and a private PostgreSQL database. The hosting vendor can wait. No separate mobile project, GraphQL layer, Redis, worker fleet, event bus or generic repository framework in phase one.

### Boundaries

| Proposed location               | Responsibility                                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `client/src/app`                | Routes, layout, navigation and composition across features.                                                      |
| `client/src/features/<feature>` | Feature UI, queries, mutations, form logic and local presentation helpers.                                       |
| `client/src/shared`             | The HTTP client, theme tokens, basic UI and genuinely reused formatters.                                         |
| `api/src/modules/<feature>`     | Controllers, injectable services, data access and pure training functions for one capability.                    |
| `api/prisma`                    | Schema and reviewed migrations. Only the API accesses the database.                                              |
| `packages/contracts`            | Shared Zod schemas, inferred API types and unit conventions. Keep this free of React, NestJS and Prisma imports. |

Let `workouts` own templates and parsing, `planning` own blocks, races, coaching rules and calendar decisions, `activities` own completed runs, intervals and feedback, `intervals` own Intervals.icu access and `garmin` own direct Garmin reads. Add `reviews` when weekly and block analysis arrive. A screen can read several modules. Overview needs no database table of its own.

## The model

**A template is reusable. A planned session is a dated prescription. An activity is evidence of what happened.** A scheduled 10 × 1 km may result in eight reps or no run. Keep all three facts.

### Relationships

```mermaid
erDiagram
    WorkoutFamily ||--o{ WorkoutTemplate : groups
    WorkoutTemplate |o--o{ PlannedSession : supplies
    WorkoutTemplate |o--o{ Activity : classifies
    TrainingBlock |o--o{ Race : includes
    TrainingBlock |o--o{ PlannedSession : contains
    Race |o--o{ PlannedSession : anchors
    CoachingPrinciple |o--o{ PlannedSession : suggests
    PlannedSession |o--o| Activity : matches
    Activity ||--o{ ActivityInterval : records
    Race |o--o| Activity : result
    TrainingBlock |o--o{ CheckIn : reviews
```

One athlete owns every top-level record. The diagram omits those repeated ownership lines. Each interval inherits its owner from its activity. A circle means optional, a bar means one and a fork means many. The optional links support standalone sessions, previous blocks and unplanned runs.

### What to store

Use an ID on each row. Use `athleteId` on each directly owned record. A question mark means nullable. The table lists the main fields for each model.

| Model                 | Essential fields                                                                                                                                                                                                                   | Purpose                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Athlete**           | `timeZone`, `paceTargets`, `preferences`                                                                                                                                                                                           | One private profile. Default to Europe/Zagreb and metric units. Store current thresholds, race pace targets and usual training days as validated settings.    |
| **WorkoutFamily**     | `name`, `intent`                                                                                                                                                                                                                   | A manually curated group such as Threshold intervals. The same distance at 5K intensity can belong to a different family.                                     |
| **WorkoutTemplate**   | `familyId`, `name`, `rawText`, `definition`, `archivedAt?`                                                                                                                                                                         | One library variation, such as 10 × 1 km threshold with 60 s jog. Preserve the athlete's original wording.                                                    |
| **PlannedSession**    | `localDate`, `templateId?`, `blockId?`, `raceId?`, `principleId?`, `prescription`, `state`, `locked`, `revision`, `decision?`, `changeReason?`                                                                                     | One calendar entry. Freeze the steps, targets and shorthand here. Keep the recommendation and the athlete's response. Allow more than one session per date.   |
| **Activity**          | `startedAt`, `localDate`, `sport`, `source`, `externalId?`, `fileHash?`, `plannedSessionId?`, `performedTemplateId?`, `distanceM?`, `timerS?`, `avgHrBpm?`, `surface?`, `rpe?`, `feel?`, `notes?`, `isKey`, `feedbackDismissedAt?` | A completed workout from Garmin, a FIT file or manual entry. Feedback stays here in phase one. Classify what was performed independently of what was planned. |
| **ActivityInterval**  | `activityId`, `sequence`, `setIndex?`, `repIndex?`, `role`, `distanceM?`, `timerS?`, `avgHrBpm?`, `sourceLapRefs?`, `classificationSource`, `intent?`                                                                              | Ordered actual warm-up, work, recovery, cool-down or unknown segments. Preserve enough evidence to correct the mapping.                                       |
| **TrainingBlock**     | `name`, `startsOn`, `endsOn`, `objective`, `phaseDates`                                                                                                                                                                            | One dated plan, future or historical. Store General, Race supportive and Race specific date ranges.                                                           |
| **Race**              | `blockId?`, `name`, `localDate`, `distanceM`, `priority`, `goalTimeS?`, `resultTimeS?`, `activityId?`                                                                                                                              | A, B and C events. The optional activity link connects the result to its recorded run.                                                                        |
| **CoachingPrinciple** | `key`, `title`, `text`, `source`, `link?`, `races`, `rule?`, `active`, `revision`                                                                                                                                                                   | Editable coaching knowledge. Only an active principle with a supported, validated rule can drive suggestions.                                                 |
| **CheckIn**           | `kind`, `periodStart`, `periodEnd`, `blockId?`, `reflection`, `nextAdjustment?`                                                                                                                                                    | A weekly, monthly or block reflection. A week crossing two blocks can stand alone. Calculate its numbers from the underlying records.                         |

The journal combines activities, deviations, skipped sessions and check-ins in date order. Store historical coaching notes in the block check-in. Keep text separate from the computed summaries.

**Example.** You schedule 10 × 1 km threshold but finish eight reps. Keep the prescription at ten, link the run to it, and display 8/10 with your reason. If you deliberately switched to the 8 × 1 km variation, record that separately. A stopped workout should never become a successful 8 × 1 km by accident.

### Integrity rules

- Store local training dates as PostgreSQL dates, recorded start instants as timezone-aware timestamps, distances in metres, durations in seconds and pace targets in seconds per kilometre. Keep fractional recorded values until display. A missing measurement is null.
- Require same-owner links. A session's anchor race must belong to its block when both links exist. Allow at most one A race per block, require one to generate a race plan and permit a general block without a race.
- Allow at most one linked activity per session in phase one via a unique nullable `plannedSessionId`. Keep split recordings visible for manual reconciliation. A race result links to at most one unique activity.
- Make `(activityId, sequence)`, `(athleteId, source, externalId)` for known IDs and `(athleteId, fileHash)` for known files unique. Use one check-in per athlete, kind and calendar period, and one per block for block reviews.
- Index the calendar by athlete and local date, activity history by athlete, performed template and start time, and library variants by family. Introduce more indexes only for actual query needs.
- Archive referenced templates. A material change to work volume, intent or recovery creates a new variation. A session edit changes only that session and increments its revision. Preserve completed prescriptions and the original suggestion.
- In phase one, assign actual training to blocks by the athlete's local dates. Keep analysis blocks non-overlapping for automatic attribution. Resolve overlapping historical ranges explicitly before comparing totals.

## Workout language and library

For the input `15min WU, 6x1km @5k pace ‘2 min jog , 10 CD`, the preview should read as follows.

| Part      | Interpretation                                               |
| --------- | ------------------------------------------------------------ |
| Warm-up   | 900 seconds                                                  |
| Main set  | Six work reps of 1,000 metres at the athlete's 5K pace       |
| Recovery  | Five 120-second jogs between reps under the proposed default |
| Cool-down | 600 seconds under the proposed shorthand default             |

1. Keep the exact input. Normalize case, whitespace, `x` and `×`, and straight or curly recovery marks only in the parser's working copy.
2. Parse into a versioned, ordered `definition` containing simple steps and repeat groups. Give each step one duration in seconds or metres, a role and an optional target. A group has a count, work step, optional recovery and explicit `recoverAfterLast`. Support consecutive groups for threshold plus strides.
3. Distinguish `@5k pace` from `@1minR` by the following token. Interpret bare WU/CD numbers as minutes only in those positions. Show inferred units and recovery placement in the preview. Flag unknown text with its position. Never silently drop it.
4. Save symbolic targets in the template. Resolve them against the athlete's pace settings when scheduling. Show the resulting numeric target or range. If a target is missing, keep a draft and ask for the pace before publishing.
5. The same validated definition powers preview, scheduling and Garmin conversion. The API validates again on save. The watch adapter must emit six reps with exactly five jogs in this example. An explicit recovery after the last rep changes the prescription.

Group `10×1 km`, `10×3 min`, `8×1 km` and `8×3 min` under Threshold intervals when the purpose matches. Default the progress chart to the exact variation. Family view shows the different prescriptions side by side, with the recovery type and duration visible.

### How to calculate progress

- One rep's pace is `1,000 × timerS / distanceM`. One set's pace is `1,000 × sum(work timerS) / sum(work distanceM)`. Include only matched work reps with valid positive time and distance. Show coverage, such as 8 of 10. Separate missing data from an incomplete workout.
- Example for the session table. Ten 1 km reps in 32:40 of work give 3:16/km. Ten 3-minute reps covering 9,000 m give 3:20/km. Show 30:00 versus 32:40 of work alongside the pace. The difference alone cannot establish a fitness change.
- Keep the 200 m speed set separate from the threshold set. Exclude warm-up, cool-down and recovery from work pace. Compute work HR weighted by recorded work time with HR data. Show session RPE separately.
- Show a row per workout and a drill-down per rep. Default to matched intent, structure, recovery and comparable surface. Flag changes in recovery, effort, course, weather if known, or missing intervals. Show the sample count and dates. Avoid a trend claim from one run.

## Backward planner

Use the owner's editable 10K progression as the worked example. Let D be the A race's local date.

| Order in which Forma proposes sessions | Rule                                  | Example for Zagreb 10K on Sunday 11 April 2027               |
| -------------------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| 1. Place the race                      | D                                     | 11 April                                                     |
| 2. Place the most specific session     | D − 10 days                           | Thursday 1 April · 3 × 3 km at 10K pace with 4 min recovery  |
| 3. Place its prerequisite              | 14 days before step 2, or D − 24 days | Thursday 18 March · 4 × 2 km at 10K pace with 3 min recovery |

“Two weeks prior” means **before the 3 × 3 km workout** here. Configure this as a gap between sessions. If the owner means two weeks before the race, change the rule to D − 14 and expose the four-day gap for review.

### How suggestions work without AI

1. Load phases, dates, availability, A/B/C races, rules and recent actuals. Use local calendar days. Show full weeks plus leftover days. A 14-week calendar ending on race Sunday contains 98 dates including race day.
2. Keep the written principle beside its settings. A `raceProgression` rule carries race distance, final template ID, lead days, predecessor ID and gap days. A `raceWeek` rule can let a hard B race replace a similar effort. Free text alone never triggers scheduling.
3. Place the most specific workout first, then its predecessors, walking backward toward the block start. Filter library candidates by phase, purpose, explicit recovery and workload limits. Prefer previously completed comparable sessions. Never invent training limits.
4. Protect races, completed activities, manual edits and locked dates. Offer an earlier free slot only inside the rule's allowed window. For conflicting rules, missing history or insufficient time, explain the gap and leave the decision open. Never squeeze missed sessions together.
5. Mark later workouts conditional while a prerequisite is still ahead. Once its date passes, check the matched activity and feedback. If only three of four reps were completed, or the evidence is missing, ask the athlete before advancing.
6. Show date, steps, why, supporting results and conflicts. For example, “4 × 2 km gives 8 km at 10K pace, 14 days before the 9 km session.” Save the original proposal, rule revisions, supporting IDs and response in `decision`.
7. Move from `proposed` to `planned` on acceptance. Record edits, `declined` or `skipped` with reasons. Derive full or partial completion from actuals. Preview changes before saving and update existing proposals by race, rule and progression step. Preserve declined choices. Delivery has its own status.

## Garmin integration

Keep reading and publishing independent. The capability check below is based on Garmin's public documentation. Verify current permissions for the actual account before claiming a feature is connected.

| Capability             | Intended behavior                                                                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import my runs         | Garmin Connect Personal API provides pull access to the owner's data, including activity JSON and FIT. Start with a manual refresh. Keep the personal key in server configuration and exchange it for a temporary access token. Handle expiry, revocation and rate limiting. |
| Import older runs      | Support manual Garmin activity FIT files through the same importer. Keep summary-only runs if laps are missing. Allow manual entry of old workouts, reasons and race results.                                                                                                |
| Send today's workout   | With explicit approval, post the reviewed structured workout to Intervals.icu. Its authorized Garmin connection handles the approaching week. Direct Garmin uploads require Training API access. Never claim that checking the profile verifies watch delivery.              |
| Publishing unavailable | Keep the structured preview and indicate that automatic sending is unavailable. The athlete can recreate the workout in Garmin Connect and use Send to Device. A file download alone is no proof of watch delivery.                                                          |

### Import and reconciliation

- Allow overlapping date ranges. Upsert on Garmin ID and check the file hash across upload paths. Confirm uncertain matches using sport, start and duration. Keep unplanned activities. Never merge by date alone.
- Decode laps in order. Auto Lap, manual splits and workout steps can differ. Use reliable step information where available. Mark uncertain intervals `unknown` and allow corrections. Keep summary-only runs if laps are missing.
- Write the activity and intervals in one short transaction. On retry preserve corrections, RPE, notes and confirmed links. Never replace detailed reps with a summary.
- Match the plan by provider link when available. Otherwise propose by date, sport and interval structure. Confirm ambiguous links. Highlight races, key sessions and pending feedback on Overview. All valid runs count toward volume. Save the last successful pull time for incremental imports.

### Delivery when access exists

Add `WorkoutDelivery` only with publishing access. Use one row per planned session and provider. Keep a stable UID, remote event ID and latest accepted revision. Record state, remote workout and schedule IDs when available, last attempt and sanitized failure. Keep credentials separate.

On **Send today**, check the owner, local date, accepted revision, pace targets, recovery placement and provider support. Reuse an existing success. Reconcile timeouts before retrying. Update or replace the earlier schedule explicitly after edits. Later, reuse this operation per accepted date to send a plan and report partial failures.

Show “Posted to Intervals.icu” after an accepted event. Only show “Published to Garmin Connect” with separate Garmin evidence. Reserve “On watch” for device evidence. Never publish from a page load or a draft.

## Journal, blocks and later AI

| When                          | Ask or show                                                                                                                                                             | Persist                                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| After a key activity          | “How hard was it from 1–10? How did you feel? What changed and why?”                                                                                                    | Optional RPE, feel and notes on the activity. Keep a skipped session's reason on the calendar. Show a pending prompt until answered or dismissed. |
| Weekly, Monday through Sunday | Planned vs actual km, threshold minutes, speed minutes, longest run, completed key sessions and missing feedback. “What would you repeat next week?”                    | One editable weekly reflection and next adjustment.                                                                                               |
| End of the calendar month     | Compare similar workouts, pace with HR and RPE, interruptions, race results and volume per week. Indicate partial periods. “Where did you feel stronger or more tired?” | One monthly check-in.                                                                                                                             |
| End of a block                | Compare the objective, race result, adherence and matched workouts with the prior block. “What worked, what got in the way, and what should change?”                    | Block check-in. Offer to save a lesson as a draft principle.                                                                                      |

Use an in-app prompt on the next visit when a review is due. Derive period summaries on demand. Normalize different-length blocks by exposure, show incomplete weeks and count races once. Use confirmed set intent to attribute threshold or VO₂ work. Unclassified work stays separate. Display missing planned kilometres for time-only work as unknown rather than assuming a pace.

**Example review.** “Threshold pace was unchanged over three comparable sessions. Two key days became races. The average long run was shorter.” Those are observations. “Did race weeks displace long runs?” is a question for the athlete. Avoid claiming that a specific stimulus caused the outcome.

In a later AI phase, provide only permissioned, necessary summaries and relevant approved principles to the model. Recheck provider terms and privacy before sharing data externally. Ask for supporting session IDs, conflicting evidence, uncertainty and one proposed adjustment. Keep arithmetic in the API. Require the athlete to approve any change to a principle, plan or delivery. Record the decision and subsequent result. More data cannot guarantee the right recommendation.

## Reusable engineering workflows

These two workflows are instructions for a contributor or coding agent reading this file. They require no installed skill. For a review request, report concrete findings, their effect and the smallest correction. Leave implementation for an explicit request.

### Forma React review

**Use for** a Next.js route, component, form or client query.

1. Trace the athlete's action from route to response. Compose features in the route. Avoid imports into another feature's private files. Keep UI-only types close to the consuming component.
2. Use server components for the shell. Put client boundaries around interactivity. Let TanStack Query own mutable server data. Avoid duplicate fetching in a server component and a client effect.
3. Keep typed requests and query keys with the feature. Key by the relevant filters. Acceptance refreshes the calendar and Overview. Correcting a rep refreshes history and summaries. Preserve unsaved input.
4. Use the URL for the date range, workout and comparison filters. Use local state for transient edits. Extract shared UI when the responsibilities are clear.
5. Keep Forma's theme tokens, Anton headings, Inter body and the four illustrations. Check desktop, phone, both themes, keyboard use and visible selection beyond color. On phones, give the calendar full width with details below.
6. Separate loading, empty, stale, disconnected and failed states. Keep an unresolved target editable. Confirm that saving a library variation cannot schedule or publish it.

### Forma NestJS review

**Use for** a REST endpoint, schema change, Garmin integration, planner rule or calculation.

1. Identify the owning module. Use constructor injection and explicit provider exports. Resolve cycles by moving orchestration to the caller.
2. Controllers translate HTTP. Validate input with the shared Zod schema at the Nest boundary. Services enforce ownership and domain rules. A valid date can still violate a locked plan.
3. Keep parsing, rep arithmetic and calendar calculations pure. Inject Prisma into services needing data. Extract queries when repeated or complex. Only the Garmin module talks to Garmin.
4. Select required columns, batch related reads and enforce uniqueness in PostgreSQL. Verify the expected revision on edits. Keep network calls outside transactions. Explain migration impact and rollback risk.
5. Map expected failures to Nest exceptions. Return a stable code, safe message and optional field errors. Distinguish invalid input, schedule conflicts and provider outages. Keep unexpected error details private.
6. Validate server configuration at startup. Protect both UI and API when hosted. Derive the athlete from the authenticated session on the server. Keep tokens out of browser configuration. Exclude credentials, GPS traces, FIT payloads and private notes from logs.
7. Walk through failure and retry. Importing the same 10 × 1 km twice must leave one activity, one sequence of intervals and the original RPE. A legitimate second run that afternoon stays distinct.

Use **“Run the Forma React review on the workout editor”** or **“Run the Forma NestJS review on activity import”** as example requests. For either, return findings in priority order, the affected code, a user-visible consequence and a suggested fix.

## Suggested delivery order

This is a sequence for future requests. It grants no permission to begin work.

1. **Local setup, implemented.** The Connections page checks API health and optional Intervals.icu access. The database is optional and empty.
2. **Quick entry preview.** Parse a single workout, resolve the pace and show recoveries. Preview locally before adding any publish operation.
3. **Calendar delivery.** Review the models first. Send only an approved dated session to Intervals.icu, update it without duplicates and verify it on the Forerunner 265.
4. **Activity import.** Use the Garmin Personal API or an original FIT file. Inspect measured laps before defining interpreted intervals. Reconcile plan and actual performance.
5. **History and planning.** Add library comparisons, training blocks, coaching rules and journal reviews one feature at a time.

## Reference shelf

Use the relevant chapter for the current task. External examples do not override the scope above.

- [Bulletproof React structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), [API layer](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) and [state](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md). The [testing chapter](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md) is reserved for a later decision.
- [Vercel React guidance](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) and [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components).
- [Official NestJS agent skills](https://github.com/nestjs/agent-skills). Start with `nestjs` and `nestjs-feature`. Use [NestJS modules](https://docs.nestjs.com/modules), [pipes](https://docs.nestjs.com/pipes), the [Prisma recipe](https://docs.nestjs.com/recipes/prisma) and [Prisma transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) for the chosen stack.
- [Garmin access tiers](https://developer.garmin.com/gc-developer-program/overview/), [Personal API FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/), [Training API](https://developer.garmin.com/gc-developer-program/enterprise/training-api/), [FIT JavaScript SDK](https://github.com/garmin/fit-javascript-sdk) and [Forerunner 265 workout transfer](https://www8.garmin.com/manuals/webhelp/GUID-F41EAFB3-6CC9-42DE-9C6C-9E358DBB0671/EN-US/GUID-D6E80F0C-F319-47D1-AF95-0884F3386635.html).
