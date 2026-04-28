# MediaCenter — PR Intelligence Dashboard

## Overview

A full-stack PR intelligence platform for agencies to track media mentions, reviews, social coverage, and sentiment analytics for their clients. Built as a pnpm workspace monorepo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS v4 + shadcn/ui
- **Auth**: Clerk (`@clerk/react` + `@clerk/express`)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- **Charts**: Recharts
- **Date utils**: date-fns

## Artifacts

| Artifact | Path | Description |
|---|---|---|
| `artifacts/pr-dashboard` | `/` | Frontend React app (MediaCenter) |
| `artifacts/api-server` | `/api` | Express API backend |

## Libraries

| Package | Description |
|---|---|
| `lib/db` | Drizzle ORM + PostgreSQL pool, exports all tables |
| `lib/api-spec` | OpenAPI YAML spec + Orval codegen config |
| `lib/api-zod` | Generated Zod schemas from OpenAPI |
| `lib/api-client-react` | Generated React Query hooks from OpenAPI |

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — build composite libs (required before artifact typecheck)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Frontend Pages

- `/` — Landing page (signed-out) / redirect to dashboard (signed-in)
- `/sign-in` — Clerk sign-in
- `/sign-up` — Clerk sign-up
- `/dashboard` — Overview: total stats, client performance breakdown
- `/clients` — Client list with add/delete
- `/clients/:id` — Client detail: summary stats, sentiment trend chart, top sources, tabbed content (activity, mentions, reviews, social)
- `/clients/:id/trackers` — Keyword/phrase/brand/product/person trackers management

## API Endpoints

### Clients
- `GET /api/clients` — list user's clients
- `POST /api/clients` — create client
- `GET /api/clients/:clientId` — get client
- `PUT /api/clients/:clientId` — update client
- `DELETE /api/clients/:clientId` — delete client

### Trackers
- `GET /api/clients/:clientId/trackers`
- `POST /api/clients/:clientId/trackers`
- `PUT /api/trackers/:trackerId`
- `DELETE /api/trackers/:trackerId`

### Mentions
- `GET /api/clients/:clientId/mentions`
- `POST /api/mentions`
- `DELETE /api/mentions/:mentionId`

### Reviews
- `GET /api/clients/:clientId/reviews`
- `POST /api/reviews`
- `DELETE /api/reviews/:reviewId`

### Social Mentions
- `GET /api/clients/:clientId/social-mentions`
- `POST /api/social-mentions`
- `DELETE /api/social-mentions/:socialMentionId`

### Analytics
- `GET /api/clients/:clientId/summary`
- `GET /api/clients/:clientId/sentiment-trend`
- `GET /api/clients/:clientId/top-sources`
- `GET /api/clients/:clientId/recent-activity`
- `GET /api/dashboard/overview`

### Misc
- `POST /api/seed-demo` — seed demo clients/data for the authenticated user

## Environment Variables

- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key (frontend)
- `CLERK_SECRET_KEY` — Clerk secret key (backend)
- `SESSION_SECRET` — express session secret
- `DATABASE_URL` — PostgreSQL connection string

## DB Schema

Tables: `clients`, `trackers`, `mentions`, `reviews`, `social_mentions`

All client data is scoped to `userId` (Clerk user ID). Analytics queries join by userId via subqueries.

## Codegen Notes

After running `pnpm --filter @workspace/api-spec run codegen`, Orval generates:
- `lib/api-client-react/src/generated/api.ts` — React Query hooks
- `lib/api-zod/src/generated/api.ts` — Zod schemas

The codegen script also overwrites `lib/api-zod/src/index.ts` to fix a duplicate export issue.
