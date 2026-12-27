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
  blocks: { title: "Blocks", href: "/blocks", illustration: "runners" },
  settings: { title: "Settings", href: "/settings", illustration: "shoes" },
  connections: { title: "Connections", href: "/connections", illustration: "athlete" },
} as const;
// Settings and connections are setup, not training. They sit beside the theme switch.
export const tools = [pages.settings, pages.connections] as const;
export const menu = [
  pages.overview,
  pages.workouts,
  pages.planner,
  pages.blocks,
  pages.principles,
] as const;
