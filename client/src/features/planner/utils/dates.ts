const date = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
  return (day: string) => format.format(new Date(day)).replace(",", "");
};

export const longDate = date({ weekday: "long", day: "numeric", month: "long" });

export const dayDate = date({ weekday: "short", day: "numeric", month: "short" });

export const shortDate = date({ day: "numeric", month: "short" });

export const month = date({ month: "short" });

export const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86400000;

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * 86400000).toISOString().slice(0, 10);

/** Monday is 0. */
export const weekday = (day: string) => (new Date(day).getUTCDay() + 6) % 7;

export const monday = (day: string) => addDays(day, -weekday(day));

export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
