# Architecture Breakdown & Design Patterns

<!-- 
  ╔══════════════════════════════════════════════════════════════════════════════╗
  ║  GENERATED DURING PROJECT BOOTSTRAP — Keep this file up to date as the     ║
  ║  project evolves. Update it whenever directories, modules, dependencies,   ║
  ║  or architectural decisions change.                                        ║
  ╚══════════════════════════════════════════════════════════════════════════════╝
  
  This file is the single source of truth for how your project is organized.
  It covers: directory tree, per-directory explanations, design patterns,
  technology stack, key architectural decisions, module dependencies, and
  project-wide conventions.
  
  Agents read this file to understand where to put new code and how existing
  pieces fit together. The more precise you are, the fewer mistakes agents
  will make.
  
  Maintenance rule: If a task adds or removes top-level directories, modules,
  or significant files, update this file as part of the task deliverables.
  Keep it updated — stale structure docs are worse than no docs at all.
  
  NOTE: This is a GREENFIELD project. No source code exists yet. The directory
  tree below is a PROPOSED structure based on the project description and
  tech stack. It will be updated as the project is built out.
-->

> **Last updated:** Task 0 — Project Bootstrap — YYYY-MM-DD
> **Maintenance rule:** If a task adds or removes top-level directories, modules, or significant files, update this file as part of the task deliverables.
> **Status:** PROPOSED — This project is greenfield. The structure below is the target architecture. Update this file to reflect actual state as code is implemented.

---

## Directory Tree

```
time-control-api/
├── src/
│   ├── main.ts                              ← Entry point: bootstraps NestJS app
│   ├── app.module.ts                        ← Root module: imports all feature modules
│   │
│   ├── config/
│   │   ├── config.module.ts                 ← Config module (global)
│   │   └── configuration.ts                 ← Config factory function (reads .env, validates with Joi)
│   │
│   ├── database/
│   │   ├── database.module.ts               ← TypeORM connection setup
│   │   └── migrations/                      ← Database migration files
│   │
│   ├── employees/
│   │   ├── employees.module.ts
│   │   ├── employees.controller.ts
│   │   ├── employees.service.ts
│   │   ├── entities/
│   │   │   └── employee.entity.ts
│   │   └── dto/
│   │       └── employee-response.dto.ts
│   │
│   ├── time-entries/
│   │   ├── time-entries.module.ts
│   │   ├── time-entries.controller.ts
│   │   ├── time-entries.service.ts
│   │   ├── entities/
│   │   │   └── time-entry.entity.ts
│   │   └── dto/
│   │       ├── clock-in-response.dto.ts
│   │       ├── clock-out-response.dto.ts
│   │       ├── time-entry-response.dto.ts
│   │       └── time-entry-query.dto.ts
│   │
│   ├── working-hours/
│   │   ├── working-hours.module.ts
│   │   ├── working-hours.controller.ts
│   │   ├── working-hours.service.ts
│   │   └── dto/
│   │       ├── daily-summary.dto.ts
│   │       └── weekly-summary.dto.ts
│   │
│   └── common/
│       ├── filters/
│       │   └── http-exception.filter.ts
│       ├── interceptors/
│       │   └── transform.interceptor.ts
│       ├── pipes/
│       │   └── validation.pipe.ts
│       ├── decorators/
│       │   └── employee-id.decorator.ts     ← Extracts x-employee-id from request header
│       └── interfaces/
│           └── paginated-response.interface.ts
│
├── test/
│   ├── time-entries.e2e-spec.ts
│   ├── working-hours.e2e-spec.ts
│   └── jest-e2e.json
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
├── .env.example                             ← Git-tracked env template
├── .gitignore
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
└── README.md
```

---

## Folder Descriptions

- `/src/main.ts`: Entry point. Bootstraps the NestJS application, applies global pipes, filters, and interceptors, and binds to the configured port.
- `/src/app.module.ts`: Root module. Imports all feature modules (`config`, `database`, `employees`, `time-entries`, `working-hours`) and registers global providers.
- `/src/config/`: Configuration module. Uses `@nestjs/config` with Joi validation. Reads from `.env` and exposes typed configuration via `ConfigService`. Contains `configuration.ts` (factory function mapping environment variables to a typed config object) and `config.module.ts` (global module registration).
- `/src/database/`: Database configuration and migrations. Contains `database.module.ts` (TypeORM connection setup using config values) and a `migrations/` directory for all schema changes. All schema changes must go through migrations — never rely on `synchronize: true` outside local development.
- `/src/employees/`: Employee feature module. Represents the employees who use the time control system. Contains `employees.controller.ts` (REST endpoints — may be minimal if employee management is handled externally), `employees.service.ts` (employee lookup and validation logic), `entities/employee.entity.ts` (TypeORM entity), and `dto/` (response DTOs).
- `/src/time-entries/`: Time entry feature module. The core module of the application. Handles clock-in and clock-out operations. Contains `time-entries.controller.ts` (POST `/clock-in`, POST `/clock-out`, GET `/time-entries` endpoints), `time-entries.service.ts` (business logic for creating and closing time entries, enforcing single-open-session constraint), `entities/time-entry.entity.ts` (TypeORM entity with `clockIn` and `clockOut` timestamps, employee relation), and `dto/` (request query DTOs and response DTOs).
- `/src/working-hours/`: Working hours summary module. Provides calculated views of time entry data. Contains `working-hours.controller.ts` (GET `/working-hours/daily`, GET `/working-hours/weekly` endpoints), `working-hours.service.ts` (aggregation logic that calculates total hours per day/week, handles open sessions and midnight-spanning entries), and `dto/` (daily and weekly summary response DTOs).
- `/src/common/`: Shared utilities used across all feature modules. Includes `filters/` (global HTTP exception filter for consistent error response format), `interceptors/` (response transform interceptor for wrapping responses in a standard envelope), `pipes/` (global validation pipe using `class-validator`), `decorators/` (custom parameter decorators — notably `@EmployeeId()` which extracts the `x-employee-id` header from incoming requests), and `interfaces/` (shared TypeScript interfaces such as the paginated response structure).
- `/test/`: End-to-end tests using `@nestjs/testing` and `supertest`. Each feature module has a corresponding `.e2e-spec.ts` file. The `jest-e2e.json` configures the e2e test runner.
- `/user-development/`: Human-facing development assets — prompt templates for the SDD workflow and the development guide.
- `/agent-development/`: Agent-facing pipeline — pending requests, plans, queued/done work, specs, and templates.
- `/agent-development/agent-specs/`: Project-level specifications (this file, `application-overview.md`, `agent-instructions.md`, `agent-workflow.md`, and `git-workflow.md`). Read-only context for every agent conversation. `agent-instructions.md` contains coding standards (customized per project); `agent-workflow.md` contains SDD execution rules (system-level, rarely customized).

---

## Module Dependency Graph

```
app.module
  └── imports: config, database, employees, time-entries, working-hours

employees
  └── imports: database (TypeORM feature for Employee entity)

time-entries
  └── imports: database (TypeORM feature for TimeEntry entity), employees (for employee validation)

working-hours
  └── imports: time-entries (for querying time entry data)

config
  └── imports: (none — global module)

database
  └── imports: config (for connection parameters)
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
| Package Manager | npm (or yarn — to be decided during initial setup) |
| Configuration | @nestjs/config + Joi |

---

## Key Architectural Decisions

<!-- 
  This section records "why" decisions that aren't obvious from the code alone.
  Agents benefit from understanding rationale.
-->

- **TypeORM over Prisma/Mongoose:** Chosen for its decorator-based approach which integrates naturally with NestJS's module system via `@nestjs/typeorm`. TypeORM provides first-class support for PostgreSQL, migrations, and relational data — which suits the employee→time-entry relationship model. The entity-decorator pattern keeps the style consistent with the rest of the NestJS codebase.
- **PostgreSQL over MongoDB:** Time entries are inherently relational (an entry belongs to an employee, entries have strict temporal ordering). PostgreSQL provides strong date/time functions that simplify working-hours aggregation queries, transactional guarantees for preventing race conditions on clock-in/clock-out, and well-understood indexing for date-range queries.
- **Separate working-hours module instead of inline calculation:** Working hours summaries involve aggregation logic that can grow in complexity (midnight-spanning sessions, open sessions, timezone handling). Keeping this in a dedicated module prevents the time-entries service from becoming bloated and allows independent optimization of summary queries (e.g., materialized views, caching) in the future.
- **No authentication in this service:** The API sits behind an API gateway or middleware that handles authentication. This service trusts the `x-employee-id` header. This simplifies the codebase but means the service must never be exposed directly to the internet without the gateway in front of it.
- **No Docker in initial setup:** Docker and Docker Compose may be added in a future task. The initial setup focuses on the NestJS application and a locally-running or externally-hosted PostgreSQL instance. Database connection details are configured via environment variables.

---

## Key Conventions

| Convention | Detail |
|---|---|
| **Config files** | `.env.example` is git-tracked; `.env` is gitignored. Copy and fill in values after cloning. |
| **Migrations** | All schema changes go through TypeORM migrations in `src/database/migrations/`. Never rely on `synchronize: true` outside local dev. |
| **Test files** | Unit tests: `*.spec.ts` alongside source. E2E tests: `test/*.e2e-spec.ts`. |
| **Task numbering** | Sequential across `agent-development/pending/` and `agent-development/done/requests/` combined. |
| **Timestamps** | All timestamps stored in UTC as `timestamptz` in PostgreSQL. API accepts and returns ISO 8601 format. |
| **Employee identification** | Extracted from `x-employee-id` request header via custom `@EmployeeId()` decorator. |