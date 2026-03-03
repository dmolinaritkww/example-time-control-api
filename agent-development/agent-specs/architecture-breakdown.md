# Architecture Breakdown & Design Patterns

> **Last updated:** Task 1 — Project Scaffolding — 2026-03-03
> **Maintenance rule:** If a task adds or removes top-level directories, modules, or significant files, update this file as part of the task deliverables.
> **Status:** ACTIVE — Reflects the as-built state as of Task 1. Future tasks will add feature modules (employees, time-entries, working-hours).

---

## Directory Tree

```
time-control-api/
├── src/
│   ├── main.ts                              ← Entry point: bootstraps NestJS app with global prefix, ValidationPipe, and HttpExceptionFilter
│   ├── app.module.ts                        ← Root module: imports AppConfigModule and DatabaseModule
│   │
│   ├── config/
│   │   ├── config.module.ts                 ← Global AppConfigModule with Joi validation schema (isGlobal: true)
│   │   └── configuration.ts                 ← Typed config factory function (reads .env, maps to { port, nodeEnv, database })
│   │
│   ├── database/
│   │   ├── database.module.ts               ← TypeOrmModule.forRootAsync — PostgreSQL connection via ConfigService; synchronize: false
│   │   └── migrations/                      ← Database migration files (empty — populated by future tasks)
│   │       └── .gitkeep
│   │
│   └── common/
│       ├── filters/
│       │   └── http-exception.filter.ts     ← @Catch() global filter: { statusCode, message, error, timestamp, path }
│       ├── decorators/
│       │   └── employee-id.decorator.ts     ← @EmployeeId() — extracts x-employee-id header as string | undefined
│       └── interfaces/
│           └── paginated-response.interface.ts  ← PaginatedResponse<T>: { data, total, page, limit }
│
├── test/
│   ├── app.e2e-spec.ts                      ← App bootstrap health check (verifies the app initialises without throwing)
│   └── jest-e2e.json                        ← Jest e2e test runner configuration
│
├── user-development/
│   ├── DEVELOPMENT-GUIDE.md                 ← Human-facing workflow guide
│   └── prompts/
│       ├── 0-bootstrap-specs.md
│       ├── 1-plan-task.md
│       ├── 2-execute-plan.md
│       ├── 3-request-feature.md
│       └── 4-quick-fix.md
│
├── agent-development/
│   ├── agent-specs/
│   │   ├── agent-instructions.md            ← Coding standards, dos/don'ts, naming, testing, error handling
│   │   ├── agent-workflow.md                ← Execution rules, blast radius, commit timing, spec/doc updates
│   │   ├── application-overview.md          ← What the app does, core workflows, UX goals
│   │   ├── architecture-breakdown.md        ← You are here
│   │   └── git-workflow.md                  ← Branching, commit conventions, versioning
│   ├── pending/
│   │   └── _TEMPLATE-request.md
│   ├── plans/
│   │   └── _templates/                      ← Templates for creating new plan folders
│   │       ├── manifest.json
│   │       ├── specification.md
│   │       └── stage.md
│   ├── queued/                              ← Approved plan folders ready for execution
│   └── done/
│       ├── plans/                           ← Executed plan folders (archive)
│       ├── requests/
│       └── quick-fixes/                     ← Quick fix log files
│
├── .env.example                             ← Git-tracked env template (PORT, NODE_ENV, DB_*)
├── .gitignore                               ← Includes .env, node_modules/, dist/
├── nest-cli.json                            ← NestJS CLI configuration
├── package.json                             ← npm manifest; includes typeorm CLI script
├── tsconfig.json                            ← TypeScript config (strict: true, emitDecoratorMetadata: true)
├── tsconfig.build.json                      ← Build config (excludes test/, **/*.spec.ts)
└── README.md                               ← Project-specific: setup, prerequisites, npm scripts
```

---

## Folder Descriptions

- `/src/main.ts`: Entry point. Bootstraps the NestJS application, sets the global `/api` prefix, applies the global `ValidationPipe` (whitelist, forbidNonWhitelisted, transform), applies the global `HttpExceptionFilter`, reads the port from `ConfigService`, and binds to that port.
- `/src/app.module.ts`: Root module. Currently imports `AppConfigModule` (config) and `DatabaseModule` (database). Feature modules (`employees`, `time-entries`, `working-hours`) will be added in subsequent tasks.
- `/src/config/`: Configuration module. Uses `@nestjs/config` with Joi validation. Reads from `.env` and exposes typed configuration via `ConfigService`. Contains `configuration.ts` (factory function mapping environment variables to a typed config object: `{ port, nodeEnv, database }`) and `config.module.ts` (global `AppConfigModule` registration with `isGlobal: true`).
- `/src/database/`: Database configuration and migrations. Contains `database.module.ts` (TypeORM async connection setup using `ConfigService` values) and a `migrations/` directory for all schema changes. All schema changes must go through migrations — `synchronize` is always `false`.
- `/src/common/`: Shared utilities used across all feature modules. Includes `filters/` (global `HttpExceptionFilter` — catch-all returning `{ statusCode, message, error, timestamp, path }`), `decorators/` (custom `@EmployeeId()` parameter decorator extracting the `x-employee-id` header), and `interfaces/` (shared TypeScript interfaces — `PaginatedResponse<T>`).
- `/test/`: End-to-end tests. Currently contains `app.e2e-spec.ts` (bootstrap health check — verifies the app initialises without throwing) and `jest-e2e.json` (e2e test runner config). Feature-specific e2e specs will be added as modules are implemented.
- `/user-development/`: Human-facing development assets — prompt templates for the SDD workflow and the development guide.
- `/agent-development/`: Agent-facing pipeline — pending requests, plans, queued/done work, specs, and templates.
- `/agent-development/agent-specs/`: Project-level specifications (this file, `application-overview.md`, `agent-instructions.md`, `agent-workflow.md`, and `git-workflow.md`). Read-only context for every agent conversation. `agent-instructions.md` contains coding standards (customized per project); `agent-workflow.md` contains SDD execution rules (system-level, rarely customized).

---

## Module Dependency Graph

```
app.module
  └── imports: config (AppConfigModule), database (DatabaseModule)

config (AppConfigModule)
  └── imports: (none — global module; ConfigService is available application-wide)

database (DatabaseModule)
  └── imports: config (reads connection parameters via ConfigService)

─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─
Planned future modules (not yet implemented):

employees
  └── imports: database (TypeORM feature for Employee entity)

time-entries
  └── imports: database (TypeORM feature for TimeEntry entity), employees (for employee validation)

working-hours
  └── imports: time-entries (for querying time entry data)
```

---

## Design Patterns

1. **Modular Architecture (NestJS Modules):** Every feature is encapsulated in its own module with its own controller, service, entities, and DTOs. Modules declare their dependencies explicitly via `imports` and expose functionality via `exports`. This keeps features decoupled and testable in isolation.

2. **Repository Pattern (via TypeORM):** Each entity is accessed through TypeORM's repository abstraction (`Repository<T>`), injected into services via `@InjectRepository()`. All database queries live in the service layer (or in a dedicated repository class if queries become complex). Services never call `DataSource` methods directly for standard CRUD operations.

3. **DTO Validation:** All incoming request bodies and query parameters are validated using `class-validator` decorators on DTO classes. The global `ValidationPipe` rejects malformed requests before they reach the controller. Response DTOs use `class-transformer` to control serialization and exclude internal fields.

4. **Header-Based Employee Identification:** The API does not handle authentication. It trusts an `x-employee-id` header injected by an upstream gateway. A custom `@EmployeeId()` parameter decorator extracts this header, and a guard or pipe validates that the employee exists.

5. **Configuration via Environment:** All environment-specific values (database URL, port, etc.) are loaded from `.env` files via `@nestjs/config`. A Joi schema validates required variables at startup so the app fails fast if configuration is missing rather than crashing at runtime.

6. **Separation of Recording and Reporting:** Time entry recording (clock-in/clock-out) and working hours reporting (daily/weekly summaries) are separated into distinct modules. This keeps the core recording logic simple and allows the reporting logic to evolve independently (e.g., adding monthly summaries later without touching the clock-in/clock-out flow).

---

## Technology Stack

| Component | Library / Tool |
|---|---|
| Language | TypeScript 5.x (strict mode) |
| Runtime | Node.js 20 LTS |
| Framework | NestJS 10 |
| ORM | TypeORM (`@nestjs/typeorm`) |
| Database | PostgreSQL 16 |
| Validation | class-validator, class-transformer |
| Testing | Jest (unit), supertest (e2e) |
| Package Manager | npm |
| Configuration | @nestjs/config + Joi |

---

## Key Architectural Decisions

- **TypeORM over Prisma/Mongoose:** Chosen for its decorator-based approach which integrates naturally with NestJS's module system via `@nestjs/typeorm`. TypeORM provides first-class support for PostgreSQL, migrations, and relational data — which suits the employee→time-entry relationship model. The entity-decorator pattern keeps the style consistent with the rest of the NestJS codebase.
- **PostgreSQL over MongoDB:** Time entries are inherently relational (an entry belongs to an employee, entries have strict temporal ordering). PostgreSQL provides strong date/time functions that simplify working-hours aggregation queries, transactional guarantees for preventing race conditions on clock-in/clock-out, and well-understood indexing for date-range queries.
- **Separate working-hours module instead of inline calculation:** Working hours summaries involve aggregation logic that can grow in complexity (midnight-spanning sessions, open sessions, timezone handling). Keeping this in a dedicated module prevents the time-entries service from becoming bloated and allows independent optimization of summary queries (e.g., materialized views, caching) in the future.
- **No authentication in this service:** The API sits behind an API gateway or middleware that handles authentication. This service trusts the `x-employee-id` header. This simplifies the codebase but means the service must never be exposed directly to the internet without the gateway in front of it.
- **No Docker in initial setup:** Docker and Docker Compose may be added in a future task. The initial setup focuses on the NestJS application and a locally-running or externally-hosted PostgreSQL instance. Database connection details are configured via environment variables.
- **`synchronize: false` always:** TypeORM's `synchronize: true` is disabled unconditionally — in all environments. All schema changes go through explicit TypeORM migrations in `src/database/migrations/`. This prevents accidental data loss from automatic schema diffing.

---

## Key Conventions

| Convention | Detail |
|---|---|
| **Config files** | `.env.example` is git-tracked; `.env` is gitignored. Copy and fill in values after cloning. |
| **Migrations** | All schema changes go through TypeORM migrations in `src/database/migrations/`. Never rely on `synchronize: true` in any environment. |
| **Test files** | Unit tests: `*.spec.ts` alongside source. E2E tests: `test/*.e2e-spec.ts`. |
| **Task numbering** | Sequential across `agent-development/pending/` and `agent-development/done/requests/` combined. |
| **Timestamps** | All timestamps stored in UTC as `timestamptz` in PostgreSQL. API accepts and returns ISO 8601 format. |
| **Employee identification** | Extracted from `x-employee-id` request header via custom `@EmployeeId()` decorator. |
| **Global API prefix** | All endpoints are served under `/api` (set via `app.setGlobalPrefix('api')` in `main.ts`). |
| **Error response shape** | All errors return `{ statusCode, message, error, timestamp, path }` via the global `HttpExceptionFilter`. |