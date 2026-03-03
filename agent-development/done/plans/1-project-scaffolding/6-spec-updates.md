# Stage 6: Spec Updates

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Update `agent-development/agent-specs/architecture-breakdown.md` to reflect the actual implemented state of the project after Stages 1–5. Specifically: remove the `PROPOSED` status banner, update the `Last updated` and `Status` lines, and trim the directory tree to show only the files and directories that were actually built in this task (removing future module directories that do not yet exist). Also update the Technology Stack table to confirm `npm` as the chosen package manager. No changes are expected to `agent-instructions.md`, `agent-workflow.md`, or `git-workflow.md` — this task does not introduce new coding standards or workflow changes.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `agent-development/agent-specs/architecture-breakdown.md` | The file to be updated — read current content before editing |
| `agent-development/agent-specs/agent-instructions.md` | Review for any spec changes needed (expected: none) |
| `agent-development/agent-specs/agent-workflow.md` | Review for any spec changes needed (expected: none) |
| `agent-development/agent-specs/git-workflow.md` | Review for any spec changes needed (expected: none) |
| `src/main.ts` | Confirm actual entry point content for the spec |
| `src/app.module.ts` | Confirm actual root module content for the spec |
| `src/config/configuration.ts` | Confirm actual file exists and matches spec |
| `src/config/config.module.ts` | Confirm actual file exists and matches spec |
| `src/database/database.module.ts` | Confirm actual file exists and matches spec |
| `src/database/migrations/.gitkeep` | Confirm migrations directory exists |
| `src/common/filters/http-exception.filter.ts` | Confirm actual file exists and matches spec |
| `src/common/decorators/employee-id.decorator.ts` | Confirm actual file exists and matches spec |
| `src/common/interfaces/paginated-response.interface.ts` | Confirm actual file exists and matches spec |
| `package.json` | Confirm npm as package manager and list of installed dependencies |
| `.env.example` | Confirm the file exists for reference in the spec |

### Allowed Write Access

| Path | Reason |
|---|---|
| `agent-development/agent-specs/architecture-breakdown.md` | Update to reflect actual implemented state |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT modify any `src/` files — all source code is complete from Stages 1–5.
- Do NOT modify `agent-instructions.md`, `agent-workflow.md`, or `git-workflow.md` — no workflow or coding standard changes were introduced by this task.
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 5 is marked `done` in `manifest.json`.
- [ ] All 5 implementation stages are complete and `npm run build` passes.
- [ ] All files listed in the File Manifest of `specification.md` exist at their expected paths.

---

## Instructions

### Step 6.1: Remove the PROPOSED status banner

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

At the top of `architecture-breakdown.md`, locate and remove the HTML comment block that begins with:

```
<!-- 
  ╔══════════════════════════════════════════════════════════════════════════════╗
  ║  GENERATED DURING PROJECT BOOTSTRAP ...
```

This entire comment block (from the opening `<!--` to its closing `-->`) should be deleted. It was a template notice that no longer applies once the file reflects actual implemented code.

---

### Step 6.2: Update the `Last updated` and `Status` lines

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

Locate the blockquote metadata lines near the top of the document (just after the header):

```
> **Last updated:** Task 0 — Project Bootstrap — YYYY-MM-DD
> **Maintenance rule:** If a task adds or removes top-level directories, modules, or significant files, update this file as part of the task deliverables.
> **Status:** PROPOSED — This project is greenfield. The structure below is the target architecture. Update this file to reflect actual state as code is implemented.
```

Replace these lines with:

```
> **Last updated:** Task 1 — Project Scaffolding — 2026-03-03
> **Maintenance rule:** If a task adds or removes top-level directories, modules, or significant files, update this file as part of the task deliverables.
> **Status:** ACTIVE — Reflects the as-built state as of Task 1. Future tasks will add feature modules (employees, time-entries, working-hours).
```

---

### Step 6.3: Update the Directory Tree to reflect only what was built

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

Locate the `## Directory Tree` section. The current tree shows the full proposed future structure including `employees/`, `time-entries/`, and `working-hours/` modules that do not exist yet.

Replace the entire directory tree block with the following, which shows only what was actually built in Task 1:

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

**Note:** The `employees/`, `time-entries/`, and `working-hours/` module directories have been removed from the tree — they are part of the planned future architecture but do not exist yet. They will be added back (as `ACTIVE` entries) when those modules are implemented.

---

### Step 6.4: Update the Folder Descriptions section

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

In the `## Folder Descriptions` section, remove the description entries for directories that do not yet exist:

- Remove the `/src/employees/` entry
- Remove the `/src/time-entries/` entry
- Remove the `/src/working-hours/` entry

Update the `/src/app.module.ts` entry to accurately describe the current state:

**Replace:**
```
- `/src/app.module.ts`: Root module. Imports all feature modules (`config`, `database`, `employees`, `time-entries`, `working-hours`) and registers global providers.
```

**With:**
```
- `/src/app.module.ts`: Root module. Currently imports `AppConfigModule` (config) and `DatabaseModule` (database). Feature modules (`employees`, `time-entries`, `working-hours`) will be added in subsequent tasks.
```

Keep all other folder descriptions unchanged — they accurately describe what was built.

---

### Step 6.5: Update the Module Dependency Graph

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

In the `## Module Dependency Graph` section, replace the full proposed graph with the current as-built graph:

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

### Step 6.6: Update the Technology Stack table

**File:** `agent-development/agent-specs/architecture-breakdown.md`
**Action:** modify

In the `## Technology Stack` section, locate the `Package Manager` row:

```
| Package Manager | npm (or yarn — to be decided during initial setup) |
```

Replace it with:

```
| Package Manager | npm |
```

The package manager was decided in Task 1 — `nest new` was run with `--package-manager npm` and all subsequent commands use `npm`.

---

### Step 6.7: Review other spec files for needed updates

**Action:** review (expected: no changes needed)

Open each of the following files and review them for any needed updates introduced by Task 1:

- `agent-development/agent-specs/agent-instructions.md` — Task 1 does not introduce new coding standards, dos/don'ts, or naming conventions beyond what is already documented. **Expected: no changes needed.**
- `agent-development/agent-specs/agent-workflow.md` — Task 1 does not change the SDD workflow. **Expected: no changes needed.**
- `agent-development/agent-specs/git-workflow.md` — Task 1 does not change branching or commit conventions. **Expected: no changes needed.**

If, upon review, you identify a correction or gap in any of these files that was revealed by implementing Task 1, document the change inline and make the update. Otherwise, note "Reviewed — no changes needed" for each file and proceed.

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `grep -c 'PROPOSED' agent-development/agent-specs/architecture-breakdown.md` | Prints `0` — the word PROPOSED no longer appears in the file |
| `grep 'Last updated' agent-development/agent-specs/architecture-breakdown.md` | Prints the updated `Task 1 — Project Scaffolding — 2026-03-03` line |
| `grep 'ACTIVE' agent-development/agent-specs/architecture-breakdown.md` | Prints the updated Status line |
| `grep -c 'employees/' agent-development/agent-specs/architecture-breakdown.md` | Prints `0` or only appears in the "Planned future modules" note — not as an active directory entry |

### Manual Verification

- [ ] The `PROPOSED` status banner (HTML comment block at the top) has been removed.
- [ ] The `Last updated` line reads `Task 1 — Project Scaffolding — 2026-03-03`.
- [ ] The `Status` line reads `ACTIVE — Reflects the as-built state as of Task 1.`
- [ ] The directory tree shows only directories and files that actually exist at the repo root after Stages 1–5.
- [ ] The `employees/`, `time-entries/`, and `working-hours/` module directories are absent from the active tree (they may appear in a "Planned" note).
- [ ] The Module Dependency Graph reflects only `AppConfigModule` and `DatabaseModule` as active imports in `app.module`.
- [ ] The Technology Stack table shows `npm` (not "npm or yarn") as the package manager.
- [ ] `agent-instructions.md`, `agent-workflow.md`, and `git-workflow.md` were reviewed and either updated or confirmed as not needing changes.

### Artifacts

- [ ] `agent-development/agent-specs/architecture-breakdown.md` has been updated.
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage updates spec documentation — use `docs` as the commit type.
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
docs(specs): update architecture-breakdown to reflect Task 1 as-built state
```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Revert `agent-development/agent-specs/architecture-breakdown.md` to its pre-stage state: `git checkout agent-development/agent-specs/architecture-breakdown.md`
2. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- The goal of this stage is accuracy — the spec file must describe what actually exists, not what is planned. Future tasks will add their own entries to the spec when they are implemented.
- Do not add entries for files or directories that do not yet exist. The `employees/`, `time-entries/`, and `working-hours/` directories belong in a "planned future" note, not in the active directory tree.
- If the actual implementation in Stages 1–5 diverged from the plan in any way (e.g., a file was named differently, an extra file was created, or a step was skipped), the spec must reflect the actual state — not the planned state. Read the source files directly to verify before editing the spec.