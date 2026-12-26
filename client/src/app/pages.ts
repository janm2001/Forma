export const pages = {
  overview: { title: "Overview", href: "/", illustration: "athlete" },
  workouts: { title: "Workouts", href: "/workouts", illustration: "coach" },
  planner: { title: "Planner", href: "/planner", illustration: "shoes" },
  principles: {
    title: "Principles",
    href: "/principles",
    illustration: "coaching",
    label: "Knowledge base",
    lead: "Coaching",
  },
  connections: { title: "Connections", href: "/connections", illustration: "athlete" },
} as const;
// Connections is setup, not training. It sits beside the theme switch.
export const menu = [pages.overview, pages.workouts, pages.planner, pages.principles] as const;
