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
| Zod with React Hook Form                      | Share request shapes and validation messages. Every form with typed values uses both. Quick entry stays a single input that opens the editor.                 |
| NestJS REST API                               | One place for athlete access, parsing, planning, persistence and Garmin credentials. Ordinary JSON endpoints are enough.                                      |
| PostgreSQL with Prisma ORM and migrations     | Foreign keys and unique constraints protect history. Interval rows support SQL analysis. JSONB holds small, ordered workout definitions that vary by session. |
| Garmin FIT JavaScript SDK when import starts  | Decode original activity data with a maintained format reader. Keep Garmin-specific terminology in the integration module.                                    |

Use an ordinary Node runtime for the API and a private PostgreSQL database. The hosting vendor can wait. No separate mobile project, GraphQL layer, Redis, worker fleet, event bus or generic repository framework in phase one.

### Boundaries

| Location                        | Responsibility                                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `client/src/app`                | Routes, layout and `app/api` handlers. They compose features through each feature's `index.ts`.                  |
| `client/src/features/<feature>` | One feature, split into `api/`, `components/<area>/`, `hooks/`, `schemas/` and `utils/`.                         |
| `client/src/shared`             | The HTTP client, navigation, sync, and hooks and formatters that several features use.                           |
| `client/src/styles`             | Global styles and theme tokens.                                                                                  |
| `api/src/modules/<feature>`     | `controllers/`, `services/` and named folders with pure training functions for one capability.                  |
| `api/src/common`                | The action guard, the Zod pipe and calendar dates.                                                               |
| `api/prisma`                    | Schema and reviewed migrations. Only the API accesses the database.                                              |
| `packages/contracts`            | Shared Zod schemas, inferred API types and unit conventions. Keep this free of React, NestJS and Prisma imports. |

CLAUDE.md has the full folder rules.

Let `workouts` own templates and parsing, `planning` own plans, races, coaching rules and calendar decisions, `activities` own completed runs, intervals and feedback, `intervals` own Intervals.icu access and `garmin` own direct Garmin reads. Add `reviews` when weekly and block analysis arrive. A screen can read several modules. Overview needs no database table of its own.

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
| **TrainingBlock**     | Built for past blocks: `name`, `race`, `startsOn`, `raceOn`, `timeS?`, `activityId?`, `conclusion`, `revision`                                                                                                                                                                            | The training that led to one A race, with the conclusion of the athlete. Plans stay in TrainingPlan.                                                           |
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

The planner in `api/src/modules/planning` builds a complete dated plan from the A race backward. It uses fixed rules and plain arithmetic, never AI. The aim is about 80% right. The athlete edits the rest. See README.md for the numbers.

| Folder | Responsibility |
| --- | --- |
| `controllers/`, `services/` | Routes, and reading and saving plans, principles and settings with their revisions |
| `principles/` | `decisions.ts` answers from the principles that are on. The athlete's own approach decides, then Davis, Canova and Bakken. `rules.ts` finds the ones that disagree. |
| `paces/` | `paces.ts` has percent of pace, controlled threshold, symbolic paces such as `@goal`, `@800m` or `@95% 10k`, and the pace for any race length. `legend.ts` says what each pace of a plan stands for. |
| `workouts/` | `programs/` has one file of workouts per race, with their sources. `vary.ts` makes a smaller or other version of a workout that is already in the plan. `demand.ts` compares how demanding race pace sessions are. `library/` has more researched workouts per race, which only the athlete picks. `options.ts` lists the workouts the athlete can pick. |
| `builder/` | `build-plan.ts` runs the steps. `weeks.ts` sets phases, weekly kilometres and the workouts of each week. `schedule.ts` finds the best weekdays, different from the week before, among layouts that respect recovery. `specific-work.ts` fills the race specific sessions once their dates are known and decides which one is the peak. `build-up.ts` makes a long run easier when nothing leads up to it. `place-workouts.ts` and `fill-week.ts` add the special block, easy days and the final days with their reasons. |
| `edits/` | Changing or swapping days, new race times and an easier week. `repeat-step.ts` brings a missed step back, `miss-workout.ts` and `sick-days.ts` use it, and `limit-weeks.ts` keeps the weeks after days off within 10%. `notes.ts` has the reasons these edits write, which later code reads to recognize them. |
| `checks/` | `check-plan.ts` collects every rule or principle the finished plan misses |
| `analysis/` | `completed.ts` says what happened on each past day and when next week should be easier. `fitness.ts` finds race times that recent races and threshold workouts point to. `gaps.ts` finds work that was missing for too long and a day for it. `sickness.ts` says which days are sick days or the first week back. `catalog.ts` matches every workout with finished runs. `intensity.ts` has running time by effort and `recent-km.ts` what the imported runs show. `present-plan.ts` puts the answer together. |
| `storage/` | Turns database rows into plans and settings, and back |

### Rules to keep

1. Every full week has at least two workouts, or one workout and a race. Easy days around a race move workouts to other days. They never leave a week with one workout and no race.
2. Workouts have no fixed weekdays. Recovery after each kind of day decides, then variety. A plan never breaks recovery. Only the athlete's own edits can, and **Check** then says so.
3. Free text in a principle never changes a plan. Only its validated rule does. A changed rule applies to the next draft.
4. A plan has at most one special block, after the race supportive phase, with at least three easy days after it.
5. There is no easy long run for the 1500 m, 3K and 5K. The 10K uses threshold reps or a steady run instead, and keeps big endurance workouts in the race specific phase.
6. Workouts keep symbolic paces, so new race times change coming days. Write the numbers into past days before the paces change.
7. A rebuild keeps past days and edited days. Races come from the plan settings and are never edited as days.
8. Missed principles, short plans and conflicts are named in **Check**. They never block the athlete.
9. A draft never counts as the plan. Approval archives the previous one. An approved plan is final: the API refuses every change to it, and **Adjust plan** copies it into a draft. Nothing is sent from the planner.
10. Never spread easy kilometres evenly. The day after hard work stays short and the freshest days take the rest, as a double when one run would pass the longest easy run. Strides and hill sprints count within that run.
11. An athlete's edit changes only that day. A change of reps or distance keeps the workout's name, reason and source.
12. In the race supportive phase of 1500 m, 3K and 5K, every week trains both sides of race pace: one workout slower and one faster, next to threshold. Hills take turns with the fast reps. A race replaces the workout on its own side. Never let threshold push out the speed.
13. Threshold plus, threshold reps followed by short fast reps, is a threshold day with the recovery of a hard workout.
14. Only the A race comes from a list, because it needs its own workouts. B and C races can have any distance or time. A race up to 800 m needs the recovery of a hard workout.
15. Cross-training is off unless the athlete asks for it. It replaces easy runs with the same time, first after hard work, and never a workout, the day before a race or the last week. The replaced kilometres never move to other days. Always show running kilometres and total training time separately, and never count cross-training as kilometres.
16. An easy double becomes one run with the kilometres of both, up to the longest easy run. Changing a workout never leaves a second run the athlete didn’t ask to keep.
17. The exported schedule and its legend read the paces from the workout texts, so they always match the plan.
18. No workout appears twice in the same size. `workouts/vary.ts` only changes the main set, never the kind of day. The athlete's own lists and edited days stay as written, and **Check** names their repeats.
19. Ladders get faster as reps get shorter, from 110% for 600 m to 115% for 200 m. Never use one percent for a whole ladder.
20. Forma only suggests new race times or an easier week. The athlete decides, and both open a draft. Never suggest more training than planned.
21. Fitness ignores RPE, because it follows from the type of run, and treadmill workouts, because their distance is an estimate. Slower times need a race and the workouts to agree.
22. The intensity table gives no verdict, because no principle sets a limit.
23. The race specific phase of the 10K and the half marathon is filled in order: race pace, threshold reps, then speed. The 10K has at most one continuous run there. A long run close to race pace needs similar runs before it.
24. Phase lengths follow John Davis: 6/4/6 weeks in 16 and 8/6/6 in 20. A shorter plan never takes its missing weeks only from the general phase, except for the 1500 m.
25. Weekly kilometres rise at most 10% above the highest week before, or 5 km for small weeks. `mostAfter` in `weeks.ts` holds this limit for the builder and the check.
26. The race supportive phase of the 10K and the half marathon has speed close to its end, so a short phase keeps it. A race shorter than the goal race counts as speed.
27. A warning about missing work follows the athlete's limits in `gaps.ts`. Its suggestion never adds kilometres, never causes a new warning in **Check** and never takes the only day with other work.
28. In the race specific phase, race pace, work at about 95% and work at 105% each grow on their own. The most demanding race pace session is the peak, 20 to 28 days before the race, unless it is the last line of the list. It never comes first. Kept days hold their place, so a rebuild goes on where the athlete is.
29. A missed workout repeats its step the next time, and the biggest step drops out. Nothing in the plan gets harder, and a day the athlete changed can only get easier. More than half of the reps counts as done.
30. Sick days are kept in the plan settings, so a rebuild keeps them and the way back. The first week back has 70% of its kilometres and starts with two easy days. After more than 14 days the kilometres start again from there and the goal time changes too, with the old one kept as `goalBeforeS`. A goal the athlete sets replaces it.
31. **Check** doesn't complain about less work in weeks with days off. The limit of rule 25 still holds there.

Plans have two models. `TrainingPlan` has a state (draft, approved or archived), a revision and the settings: races, goal time, times the athlete can run now and weekly kilometres. Older plans still hold workout days, which are ignored. `PlanDay` is one day, or one part of a special block or a day with an evening run. They replace the proposed Race for now. A past block is a `TrainingBlock`. `TrainingSettings` is one row with the weekly kilometres, cross-training and the times the athlete can run now. The plan form and Settings both save it, and a plan keeps its own copy. PlannedSession remains the record of what was sent.

Left out until requested: marathon plans, double threshold days, storing links between planned days and runs, changing an approved plan without asking, importing cross-training, and sending more than today's workout.

## Garmin integration

Keep reading and publishing independent. The capability check below is based on Garmin's public documentation. Verify current permissions for the actual account before claiming a feature is connected.

| Capability             | Intended behavior                                                                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import my runs         | Garmin Connect Personal API provides pull access to the owner's data, including activity JSON and FIT. Start with a manual refresh. Keep the personal key in server configuration and exchange it for a temporary access token. Handle expiry, revocation and rate limiting. |
| Import older runs      | Support manual Garmin activity FIT files through the same importer. Keep summary-only runs if laps are missing. Allow manual entry of old workouts, reasons and race results.                                                                                                |
| Send today's workout   | With explicit approval, post the reviewed structured workout to Intervals.icu. Its authorized Garmin connection handles the approaching week. Direct Garmin uploads require Training API access. Never claim that checking the profile verifies watch delivery.              |
| Publishing unavailable | Keep the structured preview and indicate that automatic sending is unavailable. The athlete can recreate the workout in Garmin Connect and use Send to Device. A file download alone is no proof of watch delivery.                                                          |

### Import and reconciliation

- The Garmin Personal API leaves notes out. Read them from Intervals.icu, matched by Garmin activity ID, and only fill in empty ones.
- A treadmill distance is an estimate. `activities/laps/treadmill.ts` corrects it from the pace in the notes, or from a distance corrected in Garmin, when a run is read. Never write the correction into SourceLap.
- An import reads 90 days or one year. Older runs say little about the athlete's training now. The only exception is an import for a past block, which reads the dates of that block and leaves `lastSuccessfulPullAt` alone. Runs older than a year never change paces, fitness, a plan or the warning about missing work.
- One import runs at a time, in the background, from the newest run back. It answers at once and keeps its progress in memory. Garmin gives no numbers for its limit. About 100 requests a minute were measured in December 2026, so `garmin/services/garmin.service.ts` stays at 80. A rate limit makes the import wait, then stop with what is saved. Never raise the pace without measuring again.
- Garmin marks almost no races. `activities/races/races.ts` finds them by distance and time against the times in Settings: within 5% is a race, up to 10% is a question for the athlete. Heart rate doesn't tell races apart.
- `activities/runs/effort.ts` sets the RPE by type of run when a run is first saved or gets its type: threshold 7, or 8 with reps up to 1 km or 3 min, hills and fartlek 9, races 10. Others keep Garmin's value. An RPE the athlete entered always stays.
- A workout whose middle rep is slower than 4:00/km was run with a slower group. `hasSlowReps` in `activities/runs/summary.ts` leaves it out of variations, suggestions and planned workouts, unless the athlete chose a type. The type `group` leaves out any run. Its kilometres and easy time count. An uncorrected treadmill pace never decides this.
- Page every list of runs. Load laps only for the runs that need them.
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

Past blocks are built in `api/src/modules/reviews`. Keep these rules:

- The athlete says which races were A races. Forma only offers races that are in no block. Blocks never overlap, so a run counts once.
- The dates of a block decide its runs. Its numbers are calculated on each read and never stored.
- Race pace and threshold come from the result of that race, never from the times in Settings.
- A block with fewer than half of its weeks in Forma has no numbers and is skipped in comparisons. A week before the first imported run is unknown, not a week off.
- A difference is shown from about 15%. It never names a cause. The conclusion and the ratings belong to the athlete.
- A rating of a run is good, okay or bad. It changes no pace and no plan.
- A predicted shape uses only runs from before the race: a race, then race pace, then threshold. `shape/shape-test.ts` predicts every finished race on each read. The athlete wants to see every prediction, so show the average error beside it and call it a rough guess until it beats one fixed guess over at least five races.
- Never tune the prediction until it passes on the same races. With six races that only fits luck. Change the method for a coaching reason, and let new races test it.

Use an in-app prompt on the next visit when a review is due. Derive period summaries on demand. Normalize different-length blocks by exposure, show incomplete weeks and count races once. Use confirmed set intent to attribute threshold or VO₂ work. Unclassified work stays separate. Display missing planned kilometres for time-only work as unknown rather than assuming a pace.

**Example review.** “Threshold pace was unchanged over three comparable sessions. Two key days became races. The average long run was shorter.” Those are observations. “Did race weeks displace long runs?” is a question for the athlete. Avoid claiming that a specific stimulus caused the outcome.

In a later AI phase, provide only permissioned, necessary summaries and relevant approved principles to the model. Recheck provider terms and privacy before sharing data externally. Ask for supporting session IDs, conflicting evidence, uncertainty and one proposed adjustment. Keep arithmetic in the API. Require the athlete to approve any change to a principle, plan or delivery. Record the decision and subsequent result. More data cannot guarantee the right recommendation.

## Reusable engineering workflows

These two workflows are instructions for a contributor or coding agent reading this file. They require no installed skill. For a review request, report concrete findings, their effect and the smallest correction. Leave implementation for an explicit request.

### Forma React review

**Use for** a Next.js route, component, form or client query.

1. Trace the athlete's action from route to response. Compose features in the route. Import another feature only through its `index.ts`. Keep UI-only types close to the consuming component.
2. Use server components for the shell. Put client boundaries around interactivity. Let TanStack Query own mutable server data. Avoid duplicate fetching in a server component and a client effect.
3. Keep typed requests and query keys with the feature. Key by the relevant filters. Acceptance refreshes the calendar and Overview. Correcting a rep refreshes history and summaries. Preserve unsaved input. Build every form with typed values with React Hook Form and a schema from the feature's `schemas/`.
4. Use the URL for the date range, workout and comparison filters. Use local state for transient edits. Extract shared UI when the responsibilities are clear.
5. Keep Forma's theme tokens, Anton headings, Inter body and the four illustrations. Check desktop, phone, both themes, keyboard use and visible selection beyond color. On phones, give the calendar full width with details below.
6. Separate loading, empty, stale, disconnected and failed states. Keep an unresolved target editable. Confirm that saving a library variation cannot schedule or publish it.

### Forma NestJS review

**Use for** a REST endpoint, schema change, Garmin integration, planner rule or calculation.

1. Identify the owning module. Use constructor injection and explicit provider exports. Resolve cycles by moving orchestration to the caller.
2. Controllers translate HTTP. Validate input with `ZodPipe` and the shared Zod schema, before the controller runs. Services enforce ownership and domain rules. A valid date can still violate a locked plan.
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
