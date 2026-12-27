/** A setting of the Intervals.icu account. Null means that it couldn't be read. */
export const settingText = (value: boolean | null, yes: string, no: string) =>
  value === null ? "unknown" : value ? yes : no;
