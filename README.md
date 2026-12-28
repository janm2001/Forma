# Forma

Private training journal for one runner. Preview today’s running workout locally. With Intervals.icu configured, Forma automatically reads running settings, planned workouts, Garmin connection status, completed activities and wellness data. Only an explicit send or update saves the reviewed prescription and contacts the Intervals.icu calendar for writing.

## Run locally

Use Node.js 24 LTS with npm. Open a terminal in the extracted Forma folder beside this README. Run everything from here.

1. Run `npm ci` once. The root lockfile covers all three workspaces.
2. For the optional Intervals.icu check, copy `api/.env.example` to `api/.env`. Leave an existing file in place. On macOS or Linux use `cp -n api/.env.example api/.env`. On Windows PowerShell use `if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }`.
3. In a local editor, fill in `INTERVALS_API_KEY=` with the personal key from [Intervals.icu settings](https://intervals.icu/settings). Keep this file private. Never put the key in client code or a chat message.
4. Start both apps with `npm run dev`. Wait for Nest to finish starting. Open [Overview](http://127.0.0.1:3000/). Use [Connections](http://127.0.0.1:3000/connections), the link icon beside the theme switch, to troubleshoot access. The icon next to it opens [Settings](#settings). Stop with Ctrl+C. Restart after editing the environment file.

The apps also start without an environment file. A missing key displays setup instructions. In Connections, **Running** checks the local API only. **Connected** means that the provider accepted your key and returned your profile. It does not verify calendar writes or watch delivery. The steps to add a key appear when one is missing or rejected.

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
| `7x1km @3:21/km 1km float @3:50/km` | A float is steady running between reps. Its pace is optional. |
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

Set `GARMIN_API_KEY` in `api/.env` to your [Garmin Connect Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) key, run `npm run migrate -w api`, and restart Forma. **Connections** checks access. In [Workouts](http://127.0.0.1:3000/workouts), **Import new runs** reads the last 90 days in Europe/Zagreb and **Import last year** reads the last 12 months. Older runs are only read for a [past block](#blocks). Forma never writes to Garmin.

- An import works in the background. You can leave the page, and **Stop** keeps what is saved. Starting it again continues where it ended, also after a restart of Forma. Garmin allows about 100 requests a minute, so Forma stays at 80. A year of about 480 runs takes 6 minutes the first time. If Garmin still asks for a pause, Forma waits 1, 2 and then 5 minutes before it gives up.
- Repeat imports skip complete runs and retry runs that only have a summary. Your edits are kept. A file Garmin lists twice is imported once.
- **All runs** shows 50 runs at a time and can be limited to one year. The workout tabs show every imported workout. A session history can be limited to the last 90 days.
- The watch file supplies laps and the prescribed reps. It does not say whether reps were meant as threshold or race pace. **Needs review** asks for that once per variation, for all imported runs.
- **RPE** follows the type of run: 7 for threshold, 8 for threshold with reps up to 1 km or 3 min, 9 for hills and fartlek and 10 for races. Easy runs and other workouts keep the value from Garmin. What you enter in Forma stays.
- **Slower groups:** a workout whose middle rep is slower than 4:00/km stays out of the workout history, the paces and the suggestions. Its kilometres still count, and **All runs** shows it as “slower group”. Choose a type in the run to count it anyway, or choose **Slower group** to leave out a faster one.
- **Races** are found by distance and time, because Garmin marks almost none. A run of a race distance without reps counts as a race within 5% of your time in [Settings](#settings), or when Garmin marks it. Up to 10% slower, the **Races** tab asks you. You can add or remove the mark in any run.
- Reviewed workouts are grouped by effort and rep length. The number of reps and the recovery do not matter. A distance counts as time at 3:20/km: 45 s, 1 min and 400 m go together, then 3 min with 1 km, 5 to 8 min with 2 km, and 10 min with 3 km. Anything longer is its own group. 30 s reps stay apart from 1 min. Workouts that need review are listed one by one.
- Strides after an easy run, warm-up, recovery and cool-down come from the laps. Only the main set counts toward pace and heart rate. A session with fewer completed reps than the watch prescribed counts as partial. A rep counts as completed from 95% of its length.
- A session with reps opens with a pace graph. Each bar is a lap: width is time and height is average pace. Reps are red, the warm-up and cool-down are gray, recoveries are light gray, and the dashed line is the average rep pace. Hover, tap or use the arrow keys to read each bar. The full list of reps expands below it.
- **Notes** come from Intervals.icu, because the Garmin API leaves them out. An import matches them by Garmin activity ID and only fills in empty notes. A note you wrote or removed in Forma stays that way.
- **Treadmill runs** use the average pace in their notes, because the watch only estimates the distance. Write `3:20/km` for the reps of a workout, or `avg 4:10/km` for a whole run. In a workout, the pace corrects the reps or the whole run, whichever it is closer to. In other runs, a pace without “avg” is ignored when it is more than 15% away from the recorded one. Two different paces, or a progression such as `3:35 -> 3:26/km`, change nothing. Without a pace, the laps follow a distance you corrected in Garmin. The recorded laps are never changed, and Overview still shows the distance from Intervals.icu.
- **Library** lists every workout the planner knows for a race, by type, with its purpose, phases, source and your current paces. You can filter by race and phase, or show only what you haven’t done in the last 8 weeks. **Similar runs** counts your runs of the same type with reps of similar length. A workout is marked **Unused** when it fits the current phase of your plan and you did nothing like it in the last 8 weeks. Easy runs, special blocks and tune-ups are not in the list. The 1500 m, 3K, 5K and half marathon also have researched workouts from coaches such as Renato Canova, John Davis and Joe Rubio. A plan uses the ones that fit its progression. The others, such as very hard sessions of elite runners, you can choose when you change a day. A note says who uses a workout, when, and whether it is shortened.
- Open a session to edit its name, effort, surface, RPE and notes, and to say how it went: good, okay or bad. These changes stay in Forma. The Personal API is read-only, so nothing is sent to Garmin Connect.

## Blocks

A block is the training that led to one A race. Run `npm run migrate -w api`, restart Forma and open [Blocks](http://127.0.0.1:3000/blocks). The list puts your blocks next to each other, and a block shows its weeks and workouts.

- **Add a block** from an imported race, or enter one by hand for a race without a watch. Forma can’t know which races were A races, so you choose. A block starts 16 weeks before its race, or after the A race before it. You can change the dates. Blocks can’t overlap.
- **The numbers** come from your runs: kilometres a week, the highest week, threshold, race pace and faster workouts with their minutes, the usual length of threshold reps, light weeks and other races. The race week doesn’t count toward the averages. Race pace is the pace you ran in that race. A light week has less than 60% of the average.
- **Compared with** lists clear differences from the block before it, from about 15%. Faster workouts are only compared between blocks for the same distance. These are differences, not causes. What worked is for you to write in **My conclusion**.
- **Predicted shape** is the time your training pointed to before the race. The last race of the eight weeks before counts first, then at least two race pace workouts of 60% of the race or more, then at least three threshold workouts, both from the six weeks before. Treadmill runs and unfinished workouts don't count. The race times in Settings turn one distance into another.
- **How good the prediction is** stands beside it. Forma predicts each of your finished races from the runs before it and compares the average error with always guessing your usual shape. Until predictions beat that guess over at least five races, the block calls them a rough guess. In December 2026 they were 1.7% off and the guess 1.4%, over six races.
- **Rate** the workouts you remember as good, okay or bad. Click the same rating again to remove it.
- **Import these weeks** reads the missing weeks of an older block from Garmin. Those runs appear in Workouts too, but never change your paces, your plan or the warning about missing work.
- With fewer than half of its weeks in Forma, a block shows no numbers and isn’t compared. Workouts without a type aren’t counted either, so the page links to them.

## Settings

Run `npm run migrate -w api`, restart Forma and open [Settings](http://127.0.0.1:3000/settings). It holds what the planner needs to know about your week. The plan form starts from the same values and saves them back, so there is one answer. Changing Settings never changes a plan. Build a new draft to use them.

- **Times you can run now** set your training paces. One is enough. **New race times** in the planner saves them here too. The goal time belongs to the race, so it stays in the plan.
- **Km a week now** and **Most km a week** are where a plan starts and the highest week it reaches, before cross-training replaces some of the running.
- **Cross-training** is off by default. One to three days a week replace an easy run with the same time on the bike, on the elliptical, swimming or aqua jogging. The days after hard work come first. Workouts, the day before a race and the last week stay. The kilometres of a replaced run are not moved to other days, so you run less while the total work stays about the same.

## Coaching principles

Run `npm run migrate -w api`, restart Forma and open [Principles](http://127.0.0.1:3000/principles). It is a journal of what you want in your training. The [planner](#planner) follows the principles that are on.

- Write the principle in your own words. Then choose the races it is for, what it decides, and the answer for the General, Race supportive and Race specific phases.
- A principle can decide a type of training (leave out, include or days a week), weekly mileage as a percent of your highest week with its own number for race week, how many workouts a week has, the longest easy run in minutes, the easy days after each kind of workout, the length of each phase, or the workouts to use. Workouts use the same shorthand as Create workout, one per line. Their paces can also be a percent, such as `7x1km @95% 10k pace 1km float @80% 10k pace`.
- Plans follow the numbers of a principle, never its text.
- **Draft** principles stay out of plans. **Turn on** needs at least one race and one phase. A principle that decides nothing is kept as a **Note**.
- **What this changes** compares your plan built with and without your edit before you save it. Days you changed yourself count too, and it says how many a new draft would keep. For a principle that is on and has no edits, it shows what turning it off would do. It saves nothing.
- **Disagrees with** lists principles that give another answer for the same race and phase. A plan follows your own approach first, then John Davis, Renato Canova and Marius Bakken. Lists of workouts never disagree.
- **From** and **Link** record where the idea comes from. The list groups principles by **From**. Click a group, such as **My approach**, to show or hide its principles. A search shows matches from every group.

## Planner

Run `npm run migrate -w api`, restart Forma and open [Planner](http://127.0.0.1:3000/planner). Enter an A race with a goal time, any B and C races, at least one time you can run now and your kilometres a week. Forma builds every day backward from the A race with fixed rules, without AI. The A race can be 1500 m, 3K, 5K, 10K or half marathon, from 4 weeks to a year away. B and C races can have any distance or time, such as `800 m`, `10 miles` or `1 h`.

1. **Draft.** Select a day to see the workout, its paces, why it is there and which principle it follows. **Check** lists every rule or principle the plan misses. It never blocks you.
2. **Change a day.** Press **−** or **+** to change the reps or kilometres. This saves right away. You can also pick or write another workout, swap two days, and add or remove an evening run. **Make it one 13 km run** turns an easy double into one run, up to your longest easy run. **Change workout** asks whether the evening run stays. Your change never moves other days. Races only move under **Races and kilometres**.
3. **Approve plan.** The plan is then final. Overview and Planner show today’s workout with **Open in Create workout**. Sending it stays a separate step.
4. **Adjust plan** copies the approved plan into a draft. There you can change days, **New race times** gives every coming workout new paces, and **Races and kilometres** builds the plan again. Past days stay. Days you changed stay too, unless you pick another race distance. The approved plan stays active until you approve the draft, and **Discard** drops your changes.
5. **Export PDF** opens the plan as a printed schedule with one row per week, after John Davis’s 10K plan. Select **Save as PDF** and choose Save as PDF as the printer. The last page explains every pace the plan uses. It works for a draft and for the approved plan.

Each week shows the kilometres you run and the total time of all training. Cross-training counts only toward the time. The **km / min** switch decides which one stands out, and shows every run in kilometres or in time. The browser remembers it.

What Forma learns from your imported runs:

- **Past days** of the approved plan show done, cut short, changed, missed or sick, with the planned and actual reps, pace and kilometres. A workout done on another day of the same week counts. Cross-training is not imported, so it is never marked as missed.
- **Missed workouts** come back. The next workout of the same progression repeats the missed step, later ones follow one step later, and the biggest step drops out. After a missed 4×3 km you do 4×3 km again instead of 5×3 km. Race pace works the same. More than half of the reps counts as done. Forma asks about workouts of the last 14 days on Overview and in the Planner, and **Not now** hides those. A workout without a bigger one after it doesn't come back.
- **I can’t do this** and **I missed this** are on the workouts of the 14 days before and after today. A day that isn't over becomes free.
- **I’m sick** asks for the first and the last sick day. Those days become free, but races stay. The first two days back are easy running, and the first week back has 70% of its kilometres. Lost workouts repeat their step. After more than two weeks the kilometres grow again from that first week, and the goal gets slower: the share of the plan you lost is taken from the gain you were after. Choose **I’m sick** again to change the dates.
- After days off, no week has more than 10% over the highest one before it. The easy runs get shorter for that.
- **An easier week** is suggested when two workouts were missed or at most half done in the last 7 days, when you ran less than 70% of the planned kilometres, or when two workouts were more than 3% slower than planned. It has 15% fewer easy kilometres and 20% fewer reps. Races and the last week before the A race stay.
- **New race times** are suggested from races of the last 8 weeks, or from the middle one of at least three full threshold workouts of the last 6 weeks. Treadmill runs don’t count. The difference must be at least 1%, one update changes at most 2%, and Forma asks every 4 weeks or after a new race. Slower times need a race and the workouts to agree.
- **Intensity** shows the running time of each week in four groups, planned next to done: easy, threshold from 85% up to 10K pace, race pace within 2% of your goal, and faster. It gives no verdict.
- **Missing work** is one line on Overview and in the Planner while a plan is running. It appears after 3 weeks without threshold, 3 weeks of the race specific phase without race pace, or 6 weeks without speed or hills before that phase. It names the day when the plan has that work in the next 10 days. Otherwise it suggests a workout for one of those days, but only if that adds no kilometres, breaks no rule and leaves no other gap. **Not now** hides it for two weeks. It never appears in the last 10 days before the A race, and it counts only up to your last import.
- These are only suggestions. Each one opens a draft, and the approved plan stays as it is until you approve the draft.

How a plan is made:

- **Every week** has at least 2 workouts, or 1 workout and a race. A race week and an unfinished first week can have fewer.
- **Easy days:** 1 after threshold or a steady run, 2 after other workouts, 3 after a special block or a race. A race up to 800 m counts as a hard workout, with 2. Two before the A race, a B race and a special block, one before a C race. A B race week has 15% fewer kilometres.
- **Workout days** are not fixed. Forma picks them by the recovery each workout needs and avoids the weekdays of the week before. Only the special block prefers a weekend. In the race specific phase, a week with a race has one other workout.
- **Easy kilometres** follow how fresh you are. The day after a race, special block or hard workout has one run of 6 to 10 km. The day before a race has 8 km at most. The freshest days take more, as one run or a double of up to 18 km. No easy run is longer than 60 minutes, or 80 for a half marathon plan. What still doesn’t fit becomes an evening run of 5 to 8 km after threshold. **Check** names the kilometres that are left. Easy pace is estimated as 1.45 × your 10K pace.
- **Race week** has 65% of your highest week, unless your mileage principle has another number.
- **No repeats:** a workout is not used twice in the same size. Before the race specific phase the reps grow to the last time. In that phase they get fewer. When that would cut more than 30%, another rep length with about the same total is used. Workouts from your own lists and days you changed stay as you wrote them, and **Check** names those that repeat.
- **Ladders** get faster as the reps get shorter: 600 m at 110%, 400 m at 112%, 300 m at 113% and 200 m at 115%.
- **Hills** are 200 m and grow from 8 to 20 reps before the race specific phase.
- **Race specific phase of the 10K:** race pace comes first, then threshold reps from 4×3 km over 6×2 km to 10×1 km, and a day at 105% in the weeks without race pace. Only one endurance day is a continuous run, 15 km at 90%.
- **Race specific phase of the half marathon:** race pace with a float comes first, then threshold reps that grow to 3×5 km, then two steady runs and one day of 3×3 km at 10K pace. The runs are 16 km at 91% five weeks before the race and 20 km at 95% three weeks before it. The 20 km need two long steady runs in the 12 weeks before, the last one within 4 weeks. Without them the day becomes 16 km at 90%. Forma only counts runs in the plan.
- **Phases** follow John Davis: 16 weeks are 6 general, 4 race supportive and 6 race specific, and 20 weeks are 8, 6 and 6. Further weeks are general. In a shorter plan the race specific phase takes at most 40% of the weeks, and the other two share the rest in the same proportion, so 14 weeks are 5, 3 and 6. Under 8 weeks there is no general phase. The 1500 m keeps 6 race supportive and 6 race specific weeks and loses general weeks first. Your principles can replace these numbers and the ones above. **Check** says when a plan is shorter than the phase lengths of a principle.
- **Race supportive phase for 1500 m, 3K and 5K:** each week has a workout slower than race pace, one faster and a threshold day. For the 1500 m that is 5K to 3K pace, then 800 m pace, and about 6 km of threshold. Hills take turns with the fast reps every second week. When recovery leaves no room for all three, the slower workout stays first. **Check** names a week without one of the two sides.
- **Threshold plus** is the threshold day of the hill weeks in that phase: threshold reps, then short fast reps, such as 12×400 m and 10×200 m at 1500 m pace. It needs 2 easy days. The 10K has one session like it. You can pick more when you change a day.
- **Races in that phase** replace the workout on their side of race pace. A 5K before a 1500 m replaces the slower workout, and an 800 m replaces the faster one.
- **Weekly kilometres** never rise more than 10% above the highest week before, or 5 km for small weeks. When a phase is too short to reach your highest week, the rise goes on in the next one. A short plan can stay below your highest week. Below about 60 km a week the workouts alone can need more, and **Check** says so.
- **Race supportive phase of the 10K and the half marathon** follows John Davis: speed at 105–110% of race pace next to endurance at 85–95%. The two weeks before the first race pace workout have the speed. Hills take turns with speed in the earlier weeks of a longer phase. A race that is shorter than your goal race counts as speed.
- **400 m threshold reps** go up to 25 in that phase. The first time you get at most 20.
- **Peak workouts:** each race from 1500 m to the half marathon has a principle with its race pace workouts, up to the biggest session and the last one before the race. A short plan starts later in the list.
- **Progression of the race specific work:** race pace, work at about 95% and work at 105% each grow on their own. For race pace Forma compares sessions by their metres × the fourth root of the rep length, so longer reps count for more. The session with the highest number is the peak. It goes 20 to 28 days before the race, a smaller one comes last, and the ones before the peak grow in even steps. When the last session of a list is also its biggest, as for the half marathon, the peak is 10 to 14 days before the race. The biggest session needs a smaller one before it. **Check** says when the peak is more than 28 days before the race. When a plan is built again, days that stay keep their place in the progression.
- **Race specific phase for 1500 m, 3K and 5K:** the weeks take turns between race pace, a session at 105% and one at about 95%, each next to a threshold day. The one at 105% comes closest to the race. With a highest week of 80 km or more that is 2×(5×300 m) at 105% and 8×600 m at 95% for the 1500 m, 1 km and 2×(500, 300, 200 m) with 8×800 m at 95% for the 3K, and 2×(6×500 m) at 105% with 4×2 km at 95% for the 5K. With fewer kilometres these get smaller, and the built-in race pace workouts shrink less. Your own race pace lists stay as you wrote them.
- **Last race pace workout:** 10 to 14 days before the race. One special block follows the supportive phase if there is room for it.
- **Percent of pace** is `pace × (2 − percent)`, as John Davis uses it: 95% of 3:10/km is 5% slower. Neighbouring races are 5% apart, and 800 m is 7% faster than 1500 m. This fills in the times you leave out. The distance of a one hour race comes from the same paces. Race specific workouts use your goal pace. Other workouts use what you can run now.
- **Controlled threshold** depends on the rep length, as a percent of your 10K pace now: 3 km 91%, 2 km 94%, 1 km 97% and 400 m 100%.
- **Paces in a workout** can be `@goal`, `@threshold`, `@800m`, `@1500m`, `@3k`, `@5k`, `@10k`, `@half`, any of the races with a percent, or a fixed `@3:20/km`. A fixed pace does not change with new race times.

The workouts come from John Davis’s [percentages for each race](https://runningwritings.com/2023/12/percentage-based-training.html), his summary of [Renato Canova’s methods](https://static1.squarespace.com/static/5ee7adf2d2607b6317b264a2/t/617b39fd2ab06110f223ae2d/1635465725741/The-Methods-of-Renato-Canova.pdf), his [10K](https://runningwritings.com/2024/10/percentage-based-10k-training.html) and [half marathon](https://runningwritings.com/2025/07/sub-70-half-marathon-training.html) plans, Joe Rubio’s [middle distance guide](https://img.runningwarehouse.com/pdf/middle_distance_guide.pdf) and your journal. Threshold plus follows [Jakob Ingebrigtsen](https://www.letsrun.com/news/2024/05/jakob-ingebrigtsen-preps-for-pre-breakdown-of-his-latest-training-session/), [Marius Bakken](https://www.mariusbakken.com/norwegian-model-revisited.html) and others, but keeps the first part at controlled threshold. Some special blocks and steps between them are adapted. A day links to its source when it has one.

## How it works

| Location                        | Responsibility                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------- |
| client                          | Next.js App Router, CSS Modules, local Forma art and fonts, light and dark modes |
| client/src/features/connections | Status of both providers and the local API |
| client/src/features/workouts    | Editor, suggested names, preview chart, pace inputs and review                   |
| client/src/features/library | Workout library, session history charts and run editor |
| client/src/features/principles | Principles journal and rule editor |
| client/src/features/settings | Weekly kilometres, cross-training and race times |
| client/src/features/planner | Plan setup, calendar, day changes, paces, check list and the printed schedule |
| client/src/features/blocks | Past blocks: comparison, weeks, ratings and conclusions |
| client/src/features/overview | Today, activity summaries and interactive Recharts graphs |
| client/src/shared | App-wide query cache, refresh and Zagreb date change, navigation and helpers that several features use |
| api/src/modules/intervals | Provider access, multisport aggregation and wellness history |
| api/src/modules/workouts        | Deterministic parsing, pace resolution, totals and Intervals.icu text          |
| api/src/modules/garmin | Read-only Garmin access, FIT decoding and the background import |
| api/src/modules/activities | Imported runs, rep interpretation, variations, races, RPE and edits |
| api/src/modules/planning | Coaching principles and the plan builder: paces, workouts, scheduling, checks and what finished runs say |
| api/src/modules/reviews | Past blocks: their weeks, numbers, differences and predicted shape |
| api                             | NestJS on loopback port 3001. Only this process reads the personal key.          |
| packages/contracts              | Shared Zod response schemas and inferred TypeScript types                        |
| compose.yaml                    | Optional local PostgreSQL 17 service                                             |
| AGENTS.md                       | Domain rules, planner rules and proposed future data model                       |
| CLAUDE.md | Folder structure and code conventions |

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

- `POST /api/garmin/check` and `POST /api/garmin/import` require `X-Forma-Action` set to `check` or `import`. Both only read from Garmin. An import accepts `{"range":"recent"}`, `"year"`, or `{"range":"block","blockId":"<id>"}` for the weeks of a past block. It starts and answers at once. `GET /api/garmin/import` returns its progress and requires the refresh header. `POST /api/garmin/import/stop` requires `import`.
- `GET /api/activities?range=recent|all` and `GET /api/activities/:id` require the refresh header. `GET /api/activities/runs?year=2025&after=<id>` returns 50 runs and the start of the next page, and `GET /api/activities/races` returns races and possible ones. `PUT /api/activities/:id`, `PUT /api/activities/:id/rating` and `POST /api/activities/intent` require `edit` and the current revision.
- `GET /api/planning/principles` requires the refresh header. `PUT` and `DELETE /api/planning/principles/:key` require `edit`. The key is a UUID made by the client. A save needs the current revision, or 0 for a new principle. `POST …/:key/effect` requires `preview`, takes the same body as a save and returns the days of the plan that would change. It saves nothing.
- `GET /api/planning/settings` requires the refresh header. `PUT` requires `edit` and the current revision, or 0 for the first save.
- `GET /api/planning/catalog?race=10k` requires the refresh header and returns the workouts for a race with similar finished runs. Without a race it uses the one of the current plan.
- `GET /api/reviews/blocks` requires the refresh header and returns every past block with its weeks, numbers, differences and predicted shape, the test of these predictions, and the races that are in no block. `PUT` and `DELETE /api/reviews/blocks/:id` require `edit` and return the same response. The ID is a UUID made by the client. A save needs the current revision, or 0 for a new block.
- `GET /api/planning/plans` requires the refresh header and returns the draft, the approved plan and recent weekly kilometres. `POST /api/planning/plans/draft` builds a draft from the settings. `PUT /api/planning/plans/:id/days` changes a day, `POST …/:id/swap` swaps two days, `PUT …/:id/times` sets new race times, `POST …/:id/ease` opens a draft with an easier week, `POST …/:id/missed` opens a draft that repeats the missed workouts, `POST /api/planning/plans/missed` puts that question off, `POST …/:id/miss` takes a `localDate` you missed or can't do, `POST …/:id/sick` takes sick days as `from` and `to`, `POST …/:id/gap` opens a draft with the missing work, `POST /api/planning/plans/gap` puts that question off, `POST /api/planning/plans/fitness` uses or puts off suggested race times and `DELETE …/:id` discards a draft. These require `edit`. `POST …/:id/approve` requires `approve`. Every change needs the current revision and returns the same response as the GET.

### Persistence and rollback

The blocks migration adds the TrainingBlock table and an empty `rating` column on imported runs. Dropping them loses your blocks, conclusions and ratings.

The settings migration only adds the TrainingSettings table, which has one row. Dropping it loses your weekly kilometres, cross-training and race times. Each plan keeps its own copy.

The plan migration only adds the TrainingPlan and PlanDay tables. Dropping them loses your plans and the days you changed. Workouts already sent stay in PlannedSession. A replaced plan is kept as archived.

The principles migration only adds the CoachingPrinciple table. Dropping it loses your principles, which are stored nowhere else.

The Garmin migration only adds tables. Dropping them loses your notes and other edits. The runs themselves can be imported again.

The migration adds Athlete, PlannedSession and WorkoutDelivery. The API snapshots each prescription, retains prior revisions, and claims attempts in a short transaction. Requests to Intervals.icu run outside transactions. Creation supplies the stable Forma identifier as both `uid` and `external_id` with `upsertOnUid=true`. Updates require a matching external identifier (UID for legacy records) and remote event ID. A conflicting identifier blocks automatic reconciliation. The name lives in the prescription JSON and participates in the approval and revision checks. The calendar date uses Europe/Zagreb. An identical translated prescription on the same day is treated as a duplicate.

To roll back application code, stop sending first and preserve the tables. Dropping them loses revision and retry evidence while leaving remote events in place. Back up the database and reconcile identifiers before resuming.
