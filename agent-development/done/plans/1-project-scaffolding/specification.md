# Implementation Plan: Task 1 — Project Scaffolding

## Overview

This plan bootstraps the NestJS time-control API application from scratch. Starting from an empty repository (only `agent-development/` and `user-development/` exist), it scaffolds a runnable NestJS 10 application using `nest new`, moves the generated files to the repo root, installs all required production dependencies, wires up the `config` module (with Joi environment validation), sets up the `database` module (TypeORM + PostgreSQL, migrations-only), configures global `ValidationPipe` and a consistent `HttpExceptionFilter`, creates the `@EmployeeId()` parameter decorator, and produces a `.env.example` documenting every required environment variable.

No feature endpoints are created in this task. The result is a clean, minimal NestJS shell that fails fast on bad config, connects to PostgreSQL, and rejects malformed requests out of the box — ready for the employee, time-entries, and working-hours modules to be layered on top.

This plan has **5 implementation stages** plus 2 final stages for spec and documentation updates (7 stages total).

---

## Reference Documents

Before starting, the implementing agent **must** read and internalize these files:

| Document | Path | Purpose |
|---|---|---|
| Application Overview | `agent-development/agent-specs/application-overview.md` | Understand what the API does and its core workflows |
| Architecture Breakdown | `agent-development/agent-specs/architecture-breakdown.md` | Folder structure, design patterns, tech stack, module dependencies |
| Agent Instructions | `agent-development/agent-specs/agent-instructions.md` | Coding standards, dos/don'ts, naming, testing, error handling |
| Agent Workflow | `agent-development/agent-specs/agent-workflow.md` | Execution rules, blast radius, commit timing, spec/doc update rules |
| Git Workflow | `agent-development/agent-specs/git-workflow.md` | Branching strategy, commit conventions, versioning expectations |
| Task Definition | `agent-development/pending/1-project-scaffolding.md` | The full task request being implemented |

---

## Pre-Conditions

- No NestJS source code exists yet — the repo contains only `agent-development/`, `user-development/`, and a boilerplate `README.md`.
- Node.js 20 LTS is installed and available as `node` on the system PATH.
- `npm` is available (comes with Node.js).
- The NestJS CLI (`@nestjs/cli`) is either globally installed (`npm i -g @nestjs/cli`) or can be invoked via `npx`.
- A PostgreSQL 16 instance is available locally (or externally) for the final smoke-test step. If unavailable, the startup error must be a database connection error — not a code or config error.
- The implementing agent is on a feature branch (not `main`). Run `git branch --show-current` to verify before making any commits.

---

## Stages

### Stage 1: NestJS Scaffolding & TypeScript Configuration

**Complexity:** medium
**Instruction file:** `1-scaffolding-and-tsconfig.md`

Run `nest new time-control-api --package-manager npm --skip-git` from the project root. This creates a `time-control-api/` subdirectory with the standard NestJS structure. Move all generated contents up one level to the repo root so that `src/`, `package.json`, `tsconfig.json`, etc. live alongside `agent-development/` and `user-development/`. Delete the now-empty `time-control-api/` directory. Remove the three auto-generated boilerplate files (`src/app.controller.ts`, `src/app.controller.spec.ts`, `src/app.service.ts`). Verify `tsconfig.json` has `strict: true` set and no strictness overrides. Verify `tsconfig.build.json` excludes test and spec files. Run `npm install` and `npm run build` to confirm the scaffold compiles.

**Reads:** `agent-development/agent-specs/architecture-breakdown.md`, `agent-development/agent-specs/agent-instructions.md`
**Writes:** `package.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `.gitignore`, `.eslintrc.js`, `.prettierrc`

---

### Stage 2: Production Dependencies Installation

**Complexity:** small
**Instruction file:** `2-install-dependencies.md`

Install all required production dependencies that are not included in the default NestJS scaffold: `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `pg`, `joi`, `class-validator`, `class-transformer`. Add the `typeorm` npm script (`"typeorm": "typeorm-ts-node-commonjs"`) to `package.json` to enable CLI-driven migrations. Run `npm run build` to confirm no type errors were introduced.

**Reads:** `package.json`
**Writes:** `package.json`, `package-lock.json`

---

### Stage 3: Config Module & Database Module

**Complexity:** medium
**Instruction file:** `3-config-and-database-modules.md`

Create the `src/config/` module:
- `configuration.ts` — typed factory function mapping `process.env` keys to a structured config object (port, nodeEnv, database sub-object).
- `config.module.ts` — registers `ConfigModule.forRoot()` as a global module (`isGlobal: true`), loads `configuration.ts`, and validates the environment with a Joi schema that requires all `DB_*` variables and provides defaults for `PORT`, `DB_PORT`, and `NODE_ENV`.

Create the `src/database/` module:
- `database.module.ts` — configures `TypeOrmModule.forRootAsync()` via a `useFactory` that reads connection parameters from `ConfigService`. Sets `type: 'postgres'`, `synchronize: false` always, entity glob, migrations glob, and enables SQL logging only in development.
- `src/database/migrations/.gitkeep` — empty file to track the migrations directory in git.

Run `npm run build` to confirm compilation succeeds.

**Reads:** `package.json`, `tsconfig.json`, `agent-development/agent-specs/architecture-breakdown.md`, `agent-development/agent-specs/agent-instructions.md`
**Writes:** `src/config/configuration.ts`, `src/config/config.module.ts`, `src/database/database.module.ts`, `src/database/migrations/.gitkeep`

---

### Stage 4: App Shell & Common Utilities

**Complexity:** medium
**Instruction file:** `4-app-shell-and-common.md`

Update `src/app.module.ts` to import only `ConfigModule` (from `src/config/config.module.ts`) and `DatabaseModule` (from `src/database/database.module.ts`). Remove any reference to the deleted `AppController` and `AppService`.

Update `src/main.ts` to: set a global `/api` prefix, apply `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`, apply the custom `HttpExceptionFilter` globally, read the port from `ConfigService`, and log the listening port with `Logger`.

Create the three common utility files:
- `src/common/filters/http-exception.filter.ts` — `@Catch()` (no argument) filter that returns `{ statusCode, message, error, timestamp, path }` for all exceptions; uses 500/generic message for non-`HttpException` errors; logs unexpected errors with `this.logger.error(...)`.
- `src/common/decorators/employee-id.decorator.ts` — `createParamDecorator` that extracts the `x-employee-id` request header, returning `string | undefined`.
- `src/common/interfaces/paginated-response.interface.ts` — generic `PaginatedResponse<T>` interface with `data: T[]`, `total: number`, `page: number`, `limit: number`.

Run `npm run build` and `npm test`.

**Reads:** `src/app.module.ts`, `src/main.ts`, `src/config/config.module.ts`, `src/database/database.module.ts`, `agent-development/agent-specs/agent-instructions.md`, `agent-development/agent-specs/architecture-breakdown.md`
**Writes:** `src/app.module.ts`, `src/main.ts`, `src/common/filters/http-exception.filter.ts`, `src/common/decorators/employee-id.decorator.ts`, `src/common/interfaces/paginated-response.interface.ts`

---

### Stage 5: Environment & Project Files

**Complexity:** small
**Instruction file:** `5-environment-and-project-files.md`

Create `.env.example` at the project root documenting all required environment variables (`PORT`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `NODE_ENV`) with placeholder values and inline comments explaining each one.

Verify that `.gitignore` already includes `.env` (the `nest new` scaffold includes this by default). If it is missing, add it.

Confirm the `typeorm` script was added to `package.json` in Stage 2 (it should already be there).

Run `npm run build` as a final compilation check.

**Reads:** `.gitignore`, `package.json`, `src/config/config.module.ts`, `src/config/configuration.ts`
**Writes:** `.env.example`, `.gitignore` (if `.env` entry is missing), `package.json` (only if `typeorm` script was not added in Stage 2)

---

### Stage 6: Spec Updates

**Complexity:** small
**Instruction file:** `6-spec-updates.md`

Update `agent-development/agent-specs/architecture-breakdown.md` to reflect the actual implemented state:
- Remove the `PROPOSED` status banner at the top of the file.
- Update the `> **Last updated:**` line to `Task 1 — Project Scaffolding — 2026-03-03`.
- Update the `> **Status:**` line from `PROPOSED — This project is greenfield...` to `ACTIVE — Reflects the as-built state as of Task 1.`
- Confirm the directory tree matches exactly what was built in Stages 1–5 (remove future module directories not yet created, confirm `src/common/` matches the actual files created).
- Update the Technology Stack table to confirm `npm` as the chosen package manager.

No changes are expected to `agent-instructions.md`, `agent-workflow.md`, or `git-workflow.md` — this task does not introduce new coding standards or workflow changes.

**Reads:** `agent-development/agent-specs/architecture-breakdown.md`, all implemented source files from Stages 1–5
**Writes:** `agent-development/agent-specs/architecture-breakdown.md`

---

### Stage 7: Documentation Updates

**Complexity:** small
**Instruction file:** `7-documentation-updates.md`

Replace the current SDD-boilerplate `README.md` with a project-specific README covering:
- **Project title and description** — what the time-control API does.
- **Prerequisites** — Node.js 20 LTS, PostgreSQL 16.
- **Setup steps** — `cp .env.example .env`, fill in database credentials, `npm install`, `npm run start:dev`.
- **Environment variables** — brief reference table pointing to `.env.example` for full docs.
- **Available npm scripts** — table of all scripts in `package.json` (`start`, `start:dev`, `start:prod`, `build`, `test`, `test:e2e`, `typeorm`).
- **Running database migrations** — `npm run typeorm migration:run`.

**Reads:** `README.md`, `.env.example`, `package.json`, `agent-development/agent-specs/application-overview.md`
**Writes:** `README.md`

---

## Open Questions & Decisions

### Q1: Should `@nestjs/cli` be installed locally or assumed globally?

**Context:** `nest new` is the scaffolding command used in Stage 1. It can be invoked via a globally installed `@nestjs/cli` package, or via `npx @nestjs/cli`. The task request says to use `nest new`, but does not specify which approach the implementing agent should use. If the CLI is not globally installed on the agent's machine, `npx` is required. Additionally, after scaffolding, the local `package.json` will have `@nestjs/cli` as a dev dependency (it is included by default in the NestJS scaffold), so subsequent `nest` commands can be run via `npx nest` or `./node_modules/.bin/nest`.

**Options:**
- **A)** Assume a globally installed `@nestjs/cli` and use `nest new` directly.
- **B)** Use `npx @nestjs/cli@latest new ...` to avoid any global installation assumption — this is safer for reproducibility.
- **C)** Use `npx @nestjs/cli@10 new ...` to pin to NestJS 10 (matching the architecture spec) rather than latest.

**Agent's recommendation:** **Option C** — `npx @nestjs/cli@10 new time-control-api --package-manager npm --skip-git`. Pinning to version 10 ensures the generated scaffold targets NestJS 10 as specified in `architecture-breakdown.md`. Using `npx` avoids any global installation requirement, making the stage reproducible on any machine.

**Human decision:** Use Option C, use nestjs/cli at version 10.

---

### Q2: What version of `typeorm` should be installed?

**Context:** NestJS 10 is compatible with TypeORM `^0.3.x`. The `@nestjs/typeorm` package at version `^10.x` requires TypeORM `^0.3.0`. However, the exact patch/minor version to pin (e.g., `0.3.17`, `0.3.20`) is not specified in the task request. Installing without a version specifier (`npm install typeorm`) will grab the latest `0.3.x`, which is generally fine but can occasionally introduce minor regressions between patches.

**Options:**
- **A)** Install with no version pin: `npm install typeorm` — gets latest `0.3.x`, simpler.
- **B)** Install with an explicit recent stable version: `npm install typeorm@0.3.20` — more reproducible, but requires knowing the correct current version.
- **C)** Install with a caret range in the install command: `npm install typeorm@^0.3.0` — documents the compatibility bound explicitly.

**Agent's recommendation:** **Option A** — install without pinning. `npm install` will record the exact version resolved in `package-lock.json`, so reproducibility is guaranteed by the lockfile. Explicit pinning in the `npm install` command is unnecessary overhead for initial scaffolding.

**Human decision:** We will use option C, using a caret range in the install command pinning it to the major version `0.3.x`.

---

### Q3: Should `src/app.controller.spec.ts` deletion also remove the `test/app.e2e-spec.ts` file generated by `nest new`?

**Context:** The `nest new` scaffold generates both `src/app.controller.spec.ts` (a unit test for the deleted `AppController`) and `test/app.e2e-spec.ts` (an e2e test for the root app). The task request explicitly says to delete `src/app.controller.ts`, `src/app.controller.spec.ts`, and `src/app.service.ts`. It does not mention `test/app.e2e-spec.ts`.

The `test/app.e2e-spec.ts` file imports `AppController` and `AppModule` — once `AppController` is deleted and `AppModule` is stripped of its root controller, this e2e spec will likely fail or become stale. Options:

**Options:**
- **A)** Delete `test/app.e2e-spec.ts` alongside the controller/service — keeps the test suite clean, no failing tests.
- **B)** Keep `test/app.e2e-spec.ts` but update it to simply test that the app bootstraps without crashing (a minimal health check) — more conservative, provides an e2e smoke test from the start.
- **C)** Keep `test/app.e2e-spec.ts` unchanged, accept that it may have compilation warnings — defer cleanup to a later task.

**Agent's recommendation:** **Option A** — delete `test/app.e2e-spec.ts`. Since `AppController` is being removed, this file will reference a non-existent class and will either fail to compile or produce a misleading test. Keeping the test suite green from the start is important. A real e2e test file can be added when the first feature module is built.

**Human decision:** Use option B. Keep the spec but use it as a health check.

---

### Q4: Should `emitDecoratorMetadata` and `experimentalDecorators` be explicitly set in `tsconfig.json`?

**Context:** NestJS requires `emitDecoratorMetadata: true` and `experimentalDecorators: true` in `tsconfig.json` for its decorator-based dependency injection to work. The `nest new` scaffold sets both by default. However, TypeScript 5.x introduced a new native decorators proposal (not yet compatible with NestJS 10's decorator-based DI). If the scaffold does not set these flags, or if they are accidentally removed during the strict-mode verification step, the app will silently break at runtime. The task request says to set `strict: true` and not override strictness flags — it does not mention these decorator flags explicitly.

**Options:**
- **A)** Verify `emitDecoratorMetadata: true` and `experimentalDecorators: true` are present in the generated `tsconfig.json` and leave them as-is — no action needed beyond verification.
- **B)** Explicitly call out these flags in the stage instructions so the implementing agent confirms they are set correctly and does not accidentally remove them.

**Agent's recommendation:** **Option B** — explicitly verify in the stage instructions. These flags are critical for NestJS to function and are occasionally missed or removed by agents that are unfamiliar with the framework. A one-line verification check adds no cost and prevents a hard-to-diagnose runtime bug.

**Human decision:** Use option A. We want these options to be present in tsconfig.json.

---

### Q5: Where should the Joi schema for environment validation live — in `config.module.ts` or a separate `config.schema.ts` file?

**Context:** The task request says: "The Joi validation schema must be defined in `config.module.ts` (not inline in the factory)." This is unambiguous — the schema lives in `config.module.ts`. However, for larger projects the schema is sometimes split into its own `config.schema.ts` file to keep the module file short and make the schema independently importable/testable.

Given the task request is explicit, this is noted here for completeness — not as a genuine open question. The implementing agent should follow the task request.

**Options:**
- **A)** Define the Joi schema inline in `config.module.ts` — as explicitly required by the task request.
- **B)** Extract to a separate `config.schema.ts` file — NOT what the task request says; would conflict with the specification.

**Agent's recommendation:** **Option A** — follow the task request exactly. The schema stays in `config.module.ts`.

**Human decision:** We will use Option A as already defined.

---

## File Manifest

Summary of every file created or modified across all stages of this plan:

| # | File Path | Action | Stage | Content Summary |
|---|---|---|---|---|
| 1 | `package.json` | Created | 1 | NestJS scaffold package manifest; updated in Stage 2 with new deps and `typeorm` script |
| 2 | `package-lock.json` | Created | 1 | npm lockfile; updated in Stage 2 |
| 3 | `tsconfig.json` | Created | 1 | TypeScript config with `strict: true`, `emitDecoratorMetadata: true`, `experimentalDecorators: true` |
| 4 | `tsconfig.build.json` | Created | 1 | Build-specific TS config; excludes `node_modules`, `test/`, `**/*.spec.ts` |
| 5 | `nest-cli.json` | Created | 1 | NestJS CLI config as generated by `nest new` |
| 6 | `.gitignore` | Created | 1 | NestJS scaffold `.gitignore`; verified in Stage 5 to include `.env` |
| 7 | `.eslintrc.js` | Created | 1 | ESLint config as generated by `nest new` |
| 8 | `.prettierrc` | Created | 1 | Prettier config as generated by `nest new` |
| 9 | `src/main.ts` | Modified | 4 | Bootstraps app: global prefix `/api`, `ValidationPipe`, `HttpExceptionFilter`, reads port from `ConfigService` |
| 10 | `src/app.module.ts` | Modified | 4 | Root module importing only `ConfigModule` and `DatabaseModule`; no root controller or service |
| 11 | `src/config/configuration.ts` | Created | 3 | Typed config factory function mapping `process.env` keys to `{ port, nodeEnv, database: { host, port, username, password, database } }` |
| 12 | `src/config/config.module.ts` | Created | 3 | Global `ConfigModule.forRoot()` with `isGlobal: true`, `load: [configuration]`, and Joi `validationSchema` requiring all `DB_*` vars |
| 13 | `src/database/database.module.ts` | Created | 3 | `TypeOrmModule.forRootAsync()` with `useFactory` reading from `ConfigService`; `synchronize: false`; entity and migration globs |
| 14 | `src/database/migrations/.gitkeep` | Created | 3 | Empty file to track the migrations directory in git |
| 15 | `src/common/filters/http-exception.filter.ts` | Created | 4 | `@Catch()` filter returning `{ statusCode, message, error, timestamp, path }`; logs unexpected errors; 500 for non-`HttpException` |
| 16 | `src/common/decorators/employee-id.decorator.ts` | Created | 4 | `createParamDecorator` extracting `x-employee-id` header as `string \| undefined` |
| 17 | `src/common/interfaces/paginated-response.interface.ts` | Created | 4 | Generic `PaginatedResponse<T>` interface: `data: T[]`, `total: number`, `page: number`, `limit: number` |
| 18 | `.env.example` | Created | 5 | Documents `PORT`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `NODE_ENV` with placeholder values and comments |
| 19 | `agent-development/agent-specs/architecture-breakdown.md` | Modified | 6 | Remove `PROPOSED` banner; update `Last updated` and `Status` lines; trim directory tree to only files built in this task |
| 20 | `README.md` | Modified | 7 | Replace SDD boilerplate with project-specific README: description, prerequisites, setup steps, npm scripts reference, migrations guide |

**Total files created: 17 | Total files modified: 3**

---

## Post-Completion Checklist

The implementing agent must verify each item after ALL stages are complete:

- [ ] All stage `status` fields in `manifest.json` are `done` (or `skipped` with justification)
- [ ] `npm run build` exits with code 0 and zero TypeScript errors
- [ ] `npm test` passes (no failing tests — the generated `AppController` spec was deleted alongside the controller)
- [ ] `npm run start:dev` starts without crashing (startup error, if any, must be a database connection error — not a code or config error)
- [ ] Joi validation confirmed: temporarily remove a required `DB_*` variable from `.env` and verify the app refuses to start with a descriptive validation error; restore the variable
- [ ] `POST /api/anything` with an unexpected JSON field returns `400` (confirming `forbidNonWhitelisted` is active)
- [ ] `@EmployeeId()` decorator compiles and is importable with no type errors
- [ ] `.env` is NOT committed (confirmed via `.gitignore` and `git status`)
- [ ] `agent-development/agent-specs/architecture-breakdown.md` no longer has a `PROPOSED` status banner; directory tree matches actual built files
- [ ] `README.md` is the project-specific version (not the SDD boilerplate)
- [ ] No unrelated files were modified or deleted

---

## Notes for the Implementing Agent

1. The source code is the source of truth — read it directly.
2. Execute stages in order. Do not start a stage until its predecessor is marked `done` in `manifest.json`.
3. After completing each stage, update its `status` in `manifest.json` to `done` and set `current_stage` to the next stage number. Commit all changes from that stage.
4. Follow `agent-development/agent-specs/agent-workflow.md` for all execution rules (blast radius, commit timing, spec/doc update handling, post-completion file moves).
5. **`nest new` generates a subdirectory** — do not forget to move the contents up and delete the inner directory. Working in the wrong directory is the most likely source of confusion in Stage 1.
6. **Do not delete `src/app.module.ts` or `src/main.ts`** — only the boilerplate controller and service files are removed. The module and entry point files are kept and rewritten in Stage 4.
7. The `src/` directory generated by `nest new` will contain `src/app.controller.ts`, `src/app.controller.spec.ts`, `src/app.service.ts`, `src/app.module.ts`, and `src/main.ts`. Only the first three are deleted — the latter two are modified later.
8. **`synchronize: false` is non-negotiable** — the database module must never set this to `true`, not even conditionally. Future schema changes must go through migrations.
9. The `HttpExceptionFilter` must use `@Catch()` with no arguments — catching everything, not just `HttpException`. The non-`HttpException` path must log the error and return a generic 500 message (no stack trace or internal detail).
10. After all stages pass, perform the archive file moves: move the plan folder to `agent-development/done/plans/` and the request file to `agent-development/done/requests/`. Commit the moves separately as `chore: archive completed plan and request`.
