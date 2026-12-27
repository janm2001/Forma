/** Where the workouts come from. */
export const davisEvents = "https://runningwritings.com/2023/12/percentage-based-training.html";
export const davis10k = "https://runningwritings.com/2024/10/percentage-based-10k-training.html";
export const davisHalf = "https://runningwritings.com/2025/07/sub-70-half-marathon-training.html";
export const davisPeak = "https://runningwritings.com/2011/09/peaking-with-renato-canova_28.html";
export const rubio = "https://img.runningwarehouse.com/pdf/middle_distance_guide.pdf";
export const bakken = "https://www.mariusbakken.com/norwegian-model-revisited.html";
export const ingebrigtsen =
  "https://www.letsrun.com/news/2024/05/jakob-ingebrigtsen-preps-for-pre-breakdown-of-his-latest-training-session/";
export const mixed = "https://allthingsrunning.substack.com/p/workout-breakdowns-the-different";
export const toga = "https://www.togaperformance.com/training-plans/5k/";
export const canova =
  "https://static1.squarespace.com/static/5ee7adf2d2607b6317b264a2/t/617b39fd2ab06110f223ae2d/1635465725741/The-Methods-of-Renato-Canova.pdf";

export const marcus =
  "https://jonathan-marcus-mzuq.squarespace.com/performance-workouts/2019/10/1/1k-breakdowns-for-3000m";
export const ritzenhein =
  "https://run.outsideonline.com/training/workouts/ritz-on-running-workouts-for-the-5k/";
export const runnersConnect5k =
  "https://runnersconnect.net/running-training-articles/5k-specific-training/";
export const runnersConnectHalf =
  "https://runnersconnect.net/coach-corner/half-marathon-specific-training/";
export const outsideHalf =
  "https://www.outsideonline.com/health/running/training-advice/workouts/3-ingredients-for-half-marathon-training/";

const names: Record<string, string> = {
  [davisEvents]: "John Davis",
  [davis10k]: "John Davis",
  [davisHalf]: "John Davis",
  [davisPeak]: "John Davis on Renato Canova",
  [rubio]: "Joe Rubio",
  [bakken]: "Marius Bakken",
  [ingebrigtsen]: "Jakob Ingebrigtsen",
  [mixed]: "All Things Running",
  [toga]: "Toga Performance",
  [canova]: "Renato Canova",
  [marcus]: "Jonathan Marcus",
  [ritzenhein]: "Dathan Ritzenhein",
  [runnersConnect5k]: "RunnersConnect",
  [runnersConnectHalf]: "RunnersConnect",
  [outsideHalf]: "Outside",
};
/** Who a link belongs to. */
export const nameOfSource = (link: string) => names[link] ?? new URL(link).hostname;
