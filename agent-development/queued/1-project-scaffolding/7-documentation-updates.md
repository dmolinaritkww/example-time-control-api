# Stage 7: Documentation Updates

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Replace the current SDD-boilerplate `README.md` with a project-specific README for the time-control API. The new README covers: what the project is, prerequisites, setup steps, environment variable reference, available npm scripts, and how to run database migrations. After this stage, any developer who clones the repository has everything they need to get the application running locally.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `README.md` | Read current content before replacing |
| `.env.example` | Reference for environment variable documentation |
| `package.json` | Reference for available npm scripts |
| `agent-development/agent-specs/application-overview.md` | Reference for project description and purpose |

### Allowed Write Access

| Path | Reason |
|---|---|
| `README.md` | Replace SDD boilerplate with project-specific README |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT touch any `src/` files — all source code is complete from Stages 1–5.
- Do NOT touch any `agent-development/` files — spec updates were handled in Stage 6.
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 6 is marked `done` in `manifest.json`.
- [ ] All 6 prior stages are complete.
- [ ] `.env.example` exists at the repo root.
- [ ] `package.json` contains all expected scripts including `typeorm`.

---

## Instructions

### Step 7.1: Replace `README.md` with the project-specific README

**File:** `README.md`
**Action:** modify (full replacement)

Replace the entire content of `README.md` with the following:

```markdown
# time-control-api

A NestJS REST API for employee time control (clock-in / clock-out). Employees use this API to register when they start and stop working. The API tracks time entries and provides calculated summaries of working hours per day and per week.

This API is designed to be consumed by a separate front-end application. It trusts an `x-employee-id` header injected by an upstream API gateway and does not handle authentication itself.

---

## Prerequisites

| Requirement | Version |
|---|---|
| Node.js | 20 LTS (`node --version` should print `v20.x.x`) |
| npm | 10+ (bundled with Node 20) |
| PostgreSQL | 16 |

> **Note:** PostgreSQL must be running and accessible before starting the application. The API does not create the database automatically — you must create it manually (see Setup step 3).

---

## Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd <repository-directory>
```

### 2. Copy the environment file and fill in your values

```bash
cp .env.example .env
```

Open `.env` in your editor and update the database credentials to match your local PostgreSQL instance. See [Environment Variables](#environment-variables) below for a description of each variable.

### 3. Create the PostgreSQL database

Connect to your PostgreSQL instance and create the database:

```sql
CREATE DATABASE time_control;
```

Replace `time_control` with the value you set for `DB_DATABASE` in your `.env` if you changed it.

### 4. Install dependencies

```bash
npm install
```

### 5. Run database migrations

Apply all pending schema migrations to bring your database up to date:

```bash
npm run typeorm migration:run -- -d src/database/data-source.ts
```

> **Note:** A `data-source.ts` file for the TypeORM CLI will be added in a future task. If it does not yet exist, skip this step — no migrations exist yet.

### 6. Start the development server

```bash
npm run start:dev
```

The server starts with hot-reload enabled. You should see a log message like:

```
[Bootstrap] Application is running on port 3000
```

All API endpoints are served under the `/api` prefix (e.g., `POST /api/clock-in`).

---

## Environment Variables

All environment variables are documented in `.env.example`. Copy that file to `.env` and fill in your values.

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | Port the HTTP server listens on |
| `NODE_ENV` | No | `development` | Controls SQL logging and dev-only behaviour (`development` \| `production` \| `test`) |
| `DB_HOST` | **Yes** | — | Hostname or IP of the PostgreSQL server |
| `DB_PORT` | No | `5432` | Port PostgreSQL is listening on |
| `DB_USERNAME` | **Yes** | — | PostgreSQL username |
| `DB_PASSWORD` | **Yes** | — | PostgreSQL password |
| `DB_DATABASE` | **Yes** | — | Name of the PostgreSQL database |

The application will **refuse to start** if any required variable is missing or invalid — you will see a descriptive validation error in the console.

---

## Available npm Scripts

| Script | Command | Description |
|---|---|---|
| `start` | `npm start` | Start the application in production mode (requires `npm run build` first) |
| `start:dev` | `npm run start:dev` | Start with hot-reload (development) |
| `start:debug` | `npm run start:debug` | Start with hot-reload and Node.js debugger attached |
| `start:prod` | `npm run start:prod` | Run the compiled output from `dist/` |
| `build` | `npm run build` | Compile TypeScript to `dist/` |
| `test` | `npm test` | Run unit tests |
| `test:watch` | `npm run test:watch` | Run unit tests in watch mode |
| `test:cov` | `npm run test:cov` | Run unit tests with coverage report |
| `test:e2e` | `npm run test:e2e` | Run end-to-end tests |
| `lint` | `npm run lint` | Lint and auto-fix source files with ESLint |
| `format` | `npm run format` | Format source files with Prettier |
| `typeorm` | `npm run typeorm` | TypeORM CLI entry point (see Migrations) |

---

## Database Migrations

This project uses TypeORM migrations for all schema changes. The `synchronize` option is always `false` — the database schema is never modified automatically.

### Run pending migrations

```bash
npm run typeorm migration:run -- -d src/database/data-source.ts
```

### Revert the last migration

```bash
npm run typeorm migration:revert -- -d src/database/data-source.ts
```

### Generate a new migration (after modifying an entity)

```bash
npm run typeorm migration:generate -- -d src/database/data-source.ts src/database/migrations/MigrationName
```

Review the generated migration file before committing it — always verify that the SQL it will execute matches your intent.

---

## Project Structure

```
src/
├── main.ts                    ← Entry point (global prefix, ValidationPipe, HttpExceptionFilter)
├── app.module.ts              ← Root module
├── config/                    ← Environment configuration (Joi validation)
├── database/                  ← TypeORM setup and migrations
└── common/                    ← Shared filters, decorators, interfaces
```

Feature modules (`employees`, `time-entries`, `working-hours`) will be added in subsequent development tasks.

---

## API Overview

> Feature endpoints are not yet implemented. This section will be expanded as modules are added.

All endpoints are served under the `/api` prefix. The API expects an `x-employee-id` header on all feature requests, identifying the employee making the request. This header is injected by an upstream API gateway.

### Error Response Format

All errors return a consistent JSON shape:

```json
{
  "statusCode": 404,
  "message": "Employee not found",
  "error": "NOT_FOUND",
  "timestamp": "2026-03-03T14:00:00.000Z",
  "path": "/api/clock-in"
}
```

---

## License

ISC
```

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `grep -c 'Spec-Driven Development' README.md` | Prints `0` — the SDD boilerplate title is gone |
| `grep -c 'time-control-api' README.md` | Prints `1` or more — the project name appears |
| `grep -c 'Prerequisites' README.md` | Prints `1` — the prerequisites section exists |
| `grep -c 'npm run start:dev' README.md` | Prints `1` or more — setup instructions reference the dev server command |
| `grep -c 'DB_HOST' README.md` | Prints `1` or more — environment variables are documented |

### Manual Verification

- [ ] `README.md` no longer contains any SDD boilerplate content (no references to "Spec-Driven Development", "Quick Start (Step 1: Clone and Reset Git History)", etc.).
- [ ] `README.md` describes the time-control API — what it does, who uses it.
- [ ] `README.md` lists prerequisites: Node.js 20 LTS, PostgreSQL 16.
- [ ] `README.md` includes setup steps: copy `.env.example`, create database, `npm install`, run migrations, `npm run start:dev`.
- [ ] `README.md` includes an environment variable reference table matching the variables documented in `.env.example`.
- [ ] `README.md` includes a table of all available npm scripts.
- [ ] `README.md` includes instructions for running, reverting, and generating migrations.

### Artifacts

- [ ] `README.md` has been replaced with project-specific content.
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage updates human-facing documentation — use `docs` as the commit type.
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
docs: replace boilerplate README with project-specific setup and API documentation
```

---

## Post-Stage: Archive File Moves

After this stage's commit, perform the final housekeeping steps:

1. **Update `manifest.json`:**
   - Set `plan_metadata.status` to `done`
   - Set `current_stage` to `7`
   - Confirm all stage statuses are `done`

2. **Run the post-completion checklist** from `specification.md`. Verify every item.

3. **Move the plan folder:**
   ```
   mv agent-development/plans/1-project-scaffolding agent-development/done/plans/1-project-scaffolding
   ```

4. **Move the request file:**
   ```
   mv agent-development/pending/1-project-scaffolding.md agent-development/done/requests/1-project-scaffolding.md
   ```

5. **Commit the archive moves** as a separate commit:
   ```
   chore: archive completed plan and request for task 1
   ```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Revert `README.md` to its pre-stage state: `git checkout README.md`
2. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- The README content above is a starting template. The implementing agent may adjust wording for clarity, but all required sections (Prerequisites, Setup, Environment Variables, npm Scripts, Migrations) must be present.
- The `data-source.ts` file referenced in the migration commands does not exist yet — it will be added in a future task. The README notes this explicitly so developers are not confused when following the setup guide.
- The API Overview section is intentionally sparse — it will be filled in as feature modules are implemented in subsequent tasks.
- Keep the README practical and developer-focused. Avoid internal implementation details — those live in `agent-development/agent-specs/`.