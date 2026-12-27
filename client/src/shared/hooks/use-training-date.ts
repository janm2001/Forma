import { useEffect, useState } from "react";

export const trainingZone = "Europe/Zagreb";

/** Today in Zagreb. Empty until the browser has read the clock. */
export function useTrainingDate() {
  const [date, setDate] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      const now = new Date();
      setDate(new Intl.DateTimeFormat("sv-SE", { timeZone: trainingZone }).format(now));
      // Recheck hourly for clock changes and at the next local midnight.
      const remaining =
        3600000 - now.getUTCMinutes() * 60000 - now.getSeconds() * 1000 - now.getMilliseconds();
      timer = setTimeout(update, remaining + 50);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return date;
}
