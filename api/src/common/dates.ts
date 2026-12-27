const dayMs = 86400000;

export const dateInZagreb = (date: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zagreb" }).format(date);
export const todayInZagreb = () => dateInZagreb(new Date());

// Arithmetic on calendar dates, independent of DST and the server's own zone.
export const offset = (date: string, days: number) =>
  new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / dayMs;
/** Monday is 0. */
export const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
export const monday = (date: string) => offset(date, -weekday(date));
