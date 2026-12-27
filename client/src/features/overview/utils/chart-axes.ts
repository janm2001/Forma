import { shortDate } from "./format";

/** Both wellness charts share these, so their days line up. */
export const valueAxis = { tickLine: false, axisLine: false, width: 38, tickCount: 4 };
export const chartMargin = { left: 0, right: 10, top: 10, bottom: 0 };
export const dateAxis = {
  dataKey: "date",
  scale: "band",
  tickLine: false,
  axisLine: false,
  minTickGap: 25,
  tickFormatter: shortDate,
} as const;
