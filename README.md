# LeadSphere

LeadSphere is a multi-tenant CRM and lead-management platform built as a modular monolith. This repository currently contains the Stage 1 application foundations, Stage 2 local infrastructure configuration, the Stage 3 PostgreSQL schema and migrations, Stage 4 Clerk authentication and membership synchronization, Stage 5 organization APIs and RBAC, Stage 6 tenant-scoped lead management APIs, Stage 7 Elasticsearch search with transactional outbox indexing, Stage 8 background queues and workers, and the Stage 9 dashboard and lead-management interface. Frontend API integration is the next stage.

## Current foundation

- `frontend/`: Next.js App Router, TypeScript strict mode, and Tailwind CSS.
- `backend/`: Express 5 API, TypeScript strict mode, validated environment configuration, structured request logging, and a health endpoint.
- `docker-compose.yml`: PostgreSQL, single-node development Elasticsearch, password-protected Redis, backend, and frontend services with persistent data volumes and health checks.
- `backend/prisma/`: normalized tenant-aware PostgreSQL schema, generated client configuration, and initial SQL migration.
- `backend/src/modules/auth/`: Clerk authentication, database-backed organization authorization, and signed Clerk webhook synchronization.
- `backend/src/modules/organizations/`: tenant-scoped organization and membership queries, services, validation, controllers, and routes.
- `frontend/src/app/sign-in/` and `frontend/src/app/sign-up/`: Clerk-hosted sign-in and sign-up flows.
- `backend/src/modules/leads/`: tenant-scoped lead CRUD, filtering, cursor pagination, CSV import/export, assignment, audit/activity records, and transactional outbox events.
- `backend/src/modules/search/`: tenant-filtered Elasticsearch lead search with fuzzy, autocomplete, exact matching, sorting, pagination, and aggregations.
- `backend/src/workers/outbox.worker.ts`: BullMQ-backed outbox dispatcher/worker that retries Elasticsearch synchronization.
- `backend/src/infrastructure/queues/queues.ts`: centralized BullMQ queues for indexing, bulk imports, notifications, reminders, and analytics.
- `backend/src/workers/`: separate workers for imports, assignment/follow-up notifications, analytics refresh, and follow-up reminder scheduling.
- Backend infrastructure clients for Prisma/PostgreSQL, Elasticsearch, and Redis.
- `frontend/src/app/(workspace)/`: authenticated dashboard, lead list, lead detail, create/edit forms, and CSV import interface.
- `frontend/src/components/ui/`: reusable Tailwind-based buttons, cards, badges, and form controls; shared application state is managed with Redux Toolkit.

## Prerequisites

- Node.js 22 or newer and npm.
- Docker Desktop with Docker Compose v2 for running the complete service stack.

Docker was not available in the implementation environment. Compose commands below are provided for local execution and must be run on a machine with Docker Desktop installed.

## Environment configuration

From the project root, copy `.env.example` to `.env` and replace the database/Redis development passwords with locally generated, URL-safe values (letters, numbers, `_`, or `-`). Set the Clerk publishable key, secret key, and webhook signing secret from your Clerk Dashboard:

```powershell
Copy-Item .env.example .env
```

The root `.env` is consumed by Docker Compose and is excluded from version control. The local backend process instead reads `backend/.env`; copy its sample and adjust its URLs and credentials for the services you are running:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

For direct local development, set `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `CLERK_WEBHOOK_SIGNING_SECRET` in `backend/.env`. The Next.js server also needs `CLERK_SECRET_KEY` in `frontend/.env.local` for Clerk middleware and server-side authentication, alongside `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. Use the secret key from your Clerk Dashboard in both local server environments; never prefix it with `NEXT_PUBLIC_` or expose it to the browser.

Do not use the development Elasticsearch configuration in production: the Compose service disables Elasticsearch security and is intended only for a trusted local development environment.

## Run with Docker Compose

From the project root, after configuring `.env`:

```powershell
docker compose up --build
```

The frontend is available at `http://localhost:3000`, the API at `http://localhost:4000`, and the API health check at `http://localhost:4000/api/health`. PostgreSQL, Elasticsearch, and Redis are published on the ports configured in `.env`. Compose creates named volumes for all three data stores. Docker passes the Clerk publishable key to the frontend build and the server-only Clerk secret key to the frontend runtime and backend; the secret is not exposed to the browser.

To stop the services without removing persistent data:

```powershell
docker compose down
```

## Run the applications directly

Install the independently managed application dependencies:

```powershell
Set-Location frontend
npm ci
npm run dev
```

In another terminal:

```powershell
Set-Location backend
npm ci
Copy-Item .env.example .env
npm run db:generate
npm run db:migrate:dev
npm run dev
```

For local API development, start PostgreSQL, Elasticsearch, and Redis separately or with Docker Compose. Update `backend/.env` to match their connection settings. Run the required worker scripts in additional backend terminals: `npm run worker:outbox`, `npm run worker:imports`, `npm run worker:notifications`, `npm run worker:analytics`, and `npm run worker:follow-ups`.

## Database schema and migrations

The Prisma schema is in `backend/prisma/schema.prisma`. Business records carry an organization ID; composite foreign keys constrain lead relationships, assignments, team membership, and user membership to the same organization. Migrations are checked into `backend/prisma/migrations`.

With PostgreSQL running and `backend/.env` configured:

```powershell
Set-Location backend
npm ci
npm run db:generate
npm run db:migrate:dev
```

For an environment that should only apply committed migrations:

```powershell
npm run db:migrate:deploy
```

Run Prisma Studio for local inspection with `npm run db:studio`. `DATABASE_URL` is used by `prisma.config.ts` for CLI operations and by the PostgreSQL driver adapter at runtime. The Docker image generates the typed client during its build; database migrations remain an explicit deployment step.

## Clerk authentication

Create a Clerk application, configure your frontend origins, and place the API keys in the environment files above. The frontend provides `/sign-in` and `/sign-up` routes. The Express API verifies Clerk session tokens with `@clerk/express`.

Configure a Clerk webhook endpoint pointing to `https://<your-public-host>/api/webhooks/clerk` and subscribe to:

- `user.created`, `user.updated`, `user.deleted`
- `organization.created`, `organization.updated`, `organization.deleted`
- `organizationMembership.created`, `organizationMembership.updated`, `organizationMembership.deleted`

Set the endpoint's signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`. The raw request body is signature-verified before data is parsed or synchronized. Webhook updates use database upserts, persisted Clerk timestamps, soft deletion, and serializable transactions to tolerate retries and stale deliveries.

The protected `GET /api/auth/me` and `/api/organizations/current` endpoints demonstrate authorization. The backend takes the active organization from the verified Clerk session, then resolves the local organization and active user membership from PostgreSQL; it does not accept a tenant ID from the request body. `GET /api/organizations` lists only the signed-in user's active organization memberships. `GET /api/organizations/current/members` is restricted to administrators and managers and supports cursor pagination (`limit` 1–100); team-specific visibility for team leads can be added with the team module. Authorization roles are read from the database. Map Clerk organization roles `org:admin`, `org:manager`, `org:team_lead`, and `org:agent` to the corresponding LeadSphere roles. Clerk's default `org:member` role maps to `AGENT`; unknown Clerk roles also fail closed to `AGENT`. Membership and role changes are sourced from Clerk and synchronized by webhooks; no API endpoint directly edits those records.

## Stage status

Completed in this increment:

1. Initialized separate Next.js and Express/TypeScript applications.
2. Added Dockerfiles, development service configuration, persistent storage, environment samples, and health checks for PostgreSQL, Elasticsearch, and Redis.
3. Added the tenant-aware Prisma schema, generated client, and initial PostgreSQL migration.
4. Added Clerk frontend sign-in/sign-up, Express session-token verification, active organization membership checks, RBAC middleware, and signed user/organization/membership webhook sync.
5. Added organization listing, active organization details, and role-protected, cursor-paginated member listing using tenant context from the verified session.
6. Added tenant-scoped lead CRUD, search/filter/sort and cursor pagination, bounded CSV import/export, role-protected assignment, and transactional activity/audit/outbox writes.
7. Added the Elasticsearch `leads` mapping, idempotent indexing/deletion, tenant-filtered search and aggregations, and a BullMQ outbox worker with retries. Docker Compose now starts the worker separately from the API.
8. Added centralized queues and independent workers for asynchronous CSV imports, lead assignment notifications, due follow-up reminders, and cached organization analytics. Lead mutations and scheduled reminders persist queue work through PostgreSQL outbox events.
9. Added the responsive authenticated workspace shell, analytics dashboard, lead list/search/filter/sort, lead detail and assignment views, Zod-validated create/edit forms, and CSV import/export UI.

The Stage 9 interface currently uses clearly labeled sample workspace records held in Redux memory. Stage 10 will replace these preview records with tenant-scoped backend API data and persist lead actions.

## Frontend workspace

After configuring Clerk keys, sign in or create an account; both flows route to `/dashboard`. Workspace pages require a signed-in Clerk user. The dashboard includes lead KPIs, conversion trends, recent activity, campaign performance, and employee performance. The Leads section supports text search, status/priority/source filters, sorting, details, assignment, create/edit, and CSV file selection/export.

The current UI uses preview data to exercise the interactions before API wiring. Created, edited, deleted, and assigned leads remain in browser memory and are reset when the page is refreshed. CSV import selection does not upload data. Do not treat preview metrics or sample records as organization data.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Confirms that the API process is responding. |
| `GET` | `/api/auth/me` | Returns the authenticated user's active organization and database role. Requires a valid Clerk session and active organization membership. |
| `GET` | `/api/organizations` | Lists the authenticated user's active organization memberships. |
| `GET` | `/api/organizations/current` | Returns the active organization resolved from the Clerk session. |
| `GET` | `/api/organizations/current/members` | Lists active members; restricted to `ADMIN` and `MANAGER`. Accepts optional `limit` and `cursor` query parameters. |
| `POST` | `/api/leads` | Creates a lead in the active organization. |
| `GET` | `/api/leads` | Lists active-organization leads with filtering, sorting, text search, and cursor pagination. |
| `GET` | `/api/leads/:id` | Retrieves a lead in the active organization. |
| `PATCH` | `/api/leads/:id` | Updates a lead in the active organization. |
| `DELETE` | `/api/leads/:id` | Deletes a lead in the active organization. |
| `POST` | `/api/leads/:id/assign` | Assigns a lead to an active member; restricted to `ADMIN` and `MANAGER`. |
| `POST` | `/api/leads/import` | Validates and queues up to 1,000 CSV rows; returns `202` with an import job ID. Restricted to `ADMIN` and `MANAGER`; send `text/csv`. |
| `GET` | `/api/leads/import/:jobId` | Returns the queued import state and imported row count when complete; restricted to `ADMIN` and `MANAGER` in the same organization. |
| `GET` | `/api/leads/export` | Exports matching leads as CSV (maximum 10,000 rows); restricted to `ADMIN` and `MANAGER`. |
| `GET` | `/api/search/leads` | Searches indexed leads for the active organization. Supports `q`, `mode` (`fuzzy`, `standard`, `exact`, `autocomplete`), `status`, `priority`, `source`, `city`, `assignedTo`, `sortBy`, `sortOrder`, `page`, and `limit`; returns status/source/city/assignee aggregations. |
| `POST` | `/api/webhooks/clerk` | Verifies and synchronizes configured Clerk user, organization, and membership events. |

Lead list filters include `q`, `status`, `priority`, `source`, `city`, and `assignedTo`; sorting supports selected lead fields through `sortBy` and `sortOrder`. Cursor pages accept `cursor` and a `limit` from 1–100. The backend derives the organization from the verified Clerk session and requires an active local membership for lead and search endpoints; client-supplied tenant identifiers are not accepted.

This minimal health check verifies the HTTP process only; it does not yet report dependency connectivity.
#   L e a d _ P r o  
 