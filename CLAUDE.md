# Forma

Next.js client, NestJS API, PostgreSQL with Prisma, and Zod contracts that both share. AGENTS.md explains the domain and the rules of the planner. This file says how the code is organized.

## Folders

Every file lives in a named folder. First by feature, then by role. Create a folder only when something goes in it.

```
client/src/
  app/                    routes, layout and app/api handlers, nothing else
  styles/                 globals.css, colors.css
  shared/                 api/ components/ hooks/ utils/ for code that several features use
  features/<feature>/
    api/                  server actions and TanStack Query hooks
    components/<area>/    components and the CSS Module of that area
    hooks/ schemas/ utils/
    index.ts              the only entry point for pages and other features
api/src/
  config/env.ts           the only reader of process.env
  common/                 guard, Zod pipe, dates
  modules/<module>/
    <module>.module.ts
    controllers/ services/
    <subject>/            pure functions, such as planning/builder or activities/laps
packages/contracts/src/   one file of Zod schemas per subject
```

- Files use kebab-case, components PascalCase, functions and variables camelCase.
- Import another feature only through its `index.ts`.

## Backend

- **Layers:** Controllers → Services → Prisma. A controller only passes validated input to a service. Calculations are pure functions beside the services and never query the database.
- **Validation first:** Bodies and queries go through `ZodPipe` with a schema from `packages/contracts`. Routes that need the `X-Forma-Action` header use `@Action`. Both run before the controller.
- **Errors:** Throw a Nest exception with a stable `code` and a safe `message`. Never throw a raw `Error` for something the athlete can cause.
- **Database:** Keep unique rules, foreign keys and indexes in `schema.prisma`. Select only the columns you need. Check the revision on every edit. Make no network call inside a transaction. Ask before creating or running a migration.
- **Environment:** Register and validate every variable in `config/env.ts`.

## Frontend

- **One component per file.** Give each visible part of a page its own component. Move logic that hides the markup to `hooks/` or `utils/`. A helper stays in the component's file only when nothing else uses it. A component that `index.ts` exports and that uses hooks starts with `"use client"`.
- **Forms:** React Hook Form with a Zod schema from the feature's `schemas/`. The schema turns typed text into the contract type. Use `Controller` or `useController` for controlled fields and `useFieldArray` for lists. Ask before unsaved edits are lost with `useUnsavedWarning`. A plain link, search or filter is not a form.
- **Server state:** TanStack Query, through the hooks in the feature's `api/queries.ts`. Never copy a response into state, except to protect what is being typed from later reads.
- **Requests:** The browser uses `shared/api/request.ts`. Server actions use `shared/api/local-api.ts`. Components never call `fetch`.
- **Styles:** CSS Modules with the tokens in `styles/colors.css`. Each area has its own module. Classes that several areas share stay in `<feature>.module.css`, which the feature's entry component imports first.
- **Types:** Types that the client and the API share come from `packages/contracts`. Other types stay with the code that owns them.
- **Text:** The interface is in English, in short and plain sentences.

## General

- **Units in names:** `distanceM`, `durationS`, `paceSPerKm`.
- **No dead code:** Remove unused imports, variables, styles and commented-out code.
- **Before a task is done:** `npm run typecheck`, `npm run lint` without warnings and `npm run build` pass. Then try the changed flow with sample data. The project has no automated tests.
- **Context7:** Always use Context7 for library documentation, code generation, setup and configuration, without being asked.

## Reference shelf

Use the relevant chapter for the current task. External examples do not override the scope above.

- [Bulletproof React structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), [API layer](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) and [state](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md). The [testing chapter](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md) is reserved for a later decision.
- [Vercel React guidance](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) and [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components).
- [Official NestJS agent skills](https://github.com/nestjs/agent-skills). Start with `nestjs` and `nestjs-feature`. Use [NestJS modules](https://docs.nestjs.com/modules), [pipes](https://docs.nestjs.com/pipes), the [Prisma recipe](https://docs.nestjs.com/recipes/prisma) and [Prisma transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) for the chosen stack.
