/** Everything on the planner page is one address, so a change never waits for the server. */
export function showPlanner(query: Record<string, string> = {}) {
  const search = new URLSearchParams(query).toString();
  window.history.replaceState(null, "", search ? `/planner?${search}` : "/planner");
}
