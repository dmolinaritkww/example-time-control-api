# Stage 5: Environment & Project Files

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Create the `.env.example` file at the project root documenting every required environment variable with placeholder values and inline comments. Verify that `.gitignore` already includes `.env` (the `nest new` scaffold adds it by default). Confirm the `typeorm` npm script is present in `package.json` (it was added in Stage 2). Run a final `npm run build` to confirm the entire project compiles cleanly. After this stage, the application is fully ready to run — a developer can `cp .env.example .env`, fill in their database credentials, and start the server.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `.gitignore` | Verify `.env` is excluded from version control |
| `package.json` | Verify the `typeorm` script is present |
| `src/config/config.module.ts` | Confirm the Joi schema to ensure `.env.example` documents all validated variables |
| `src/config/configuration.ts` | Confirm the factory function to ensure `.env.example` keys match exactly |

### Allowed Write Access

| Path | Reason |
|---|---|
| `.env.example` | New file — documents all required environment variables |
| `.gitignore` | Only if `.env` entry is missing (should already be present from Stage 1) |
| `package.json` | Only if the `typeorm` script was somehow not added in Stage 2 (should already be present) |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT touch any `src/` files — all source code is complete from Stages 1–4.
- Do NOT create a real `.env` file — only `.env.example`. The `.env` file is created by the developer from the example and must never be committed.
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 4 is marked `done` in `manifest.json`.
- [ ] `npm run build` passes from Stage 4's verification.
- [ ] `src/config/config.module.ts` exists with the Joi validation schema.
- [ ] `src/config/configuration.ts` exists with the typed config factory.

---

## Instructions

### Step 5.1: Create `.env.example`

**File:** `.env.example`
**Action:** create

Create the file at the **repo root** (alongside `package.json`, `tsconfig.json`, etc.) with the following content exactly:

```
# =============================================================================
# time-control-api — Environment Variables
# Copy this file to .env and fill in the values for your environment.
# .env is gitignored and must never be committed to version control.
# =============================================================================

# -----------------------------------------------------------------------------
# Application
# -----------------------------------------------------------------------------

# Port the HTTP server listens on.
# Default: 3000
PORT=3000

# Node environment. Controls SQL logging verbosity and other dev-only behaviours.
# Allowed values: development | production | test
# Default: development
NODE_ENV=development

# -----------------------------------------------------------------------------
# Database (PostgreSQL 16)
# All DB_* variables are required — the application will refuse to start if any
# of these are missing or empty.
# -----------------------------------------------------------------------------

# Hostname or IP address of the PostgreSQL server.
DB_HOST=localhost

# Port PostgreSQL is listening on.
# Default: 5432
DB_PORT=5432

# PostgreSQL username used to authenticate the connection.
DB_USERNAME=postgres

# PostgreSQL password for the above username.
DB_PASSWORD=postgres

# Name of the PostgreSQL database to connect to.
# The database must already exist — TypeORM does not create it automatically.
DB_DATABASE=time_control
```

**Key points:**

- The file uses `=` assignment with no spaces around it — the standard `.env` format that `dotenv` (used internally by `@nestjs/config`) parses correctly.
- All `DB_*` variables have placeholder values that match the Joi schema in `config.module.ts`. They are NOT valid credentials — developers must replace them with real values.
- `PORT`, `DB_PORT`, and `NODE_ENV` all have their defaults shown as the placeholder values (3000, 5432, development) — this communicates what the app will use if these are omitted from a real `.env`.
- `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_DATABASE` are marked as required in the Joi schema. Their placeholder values here (`localhost`, `postgres`, `postgres`, `time_control`) are reasonable local development defaults, but the developer must set them to their actual values.
- The comment block at the top of the `DB_DATABASE` section explicitly notes that TypeORM does not auto-create the database — the developer must create it manually before starting the app.

---

### Step 5.2: Verify `.gitignore` contains `.env`

**File:** `.gitignore`
**Action:** verify (and modify only if needed)

Open `.gitignore` and confirm that one of the following patterns is present:

- `.env`
- `*.env`
- `.env*`

The `nest new` scaffold adds `.env` to `.gitignore` by default. If it is present, no changes are needed — note "Verified — `.env` is already in `.gitignore`" and proceed.

If `.env` is NOT present (this would be unexpected but possible if the scaffold was modified), add the following lines to `.gitignore`:

```
# Environment files
.env
.env.local
.env.*.local
```

Add them near the top of the file, after any existing comment blocks but before the `node_modules` or `dist` entries.

> **Important:** `.env.example` must NOT be in `.gitignore`. The example file is intentionally committed to the repository so that new developers can copy it. Only `.env` (the real secrets file) is gitignored.

---

### Step 5.3: Verify the `typeorm` npm script is present

**File:** `package.json`
**Action:** verify (and modify only if needed)

Open `package.json` and confirm the `"scripts"` section includes:

```json
"typeorm": "typeorm-ts-node-commonjs"
```

This was added in Stage 2. If it is present, no changes are needed — note "Verified — `typeorm` script is already present" and proceed.

If it is NOT present (this would indicate Stage 2's step was missed), add it now to the `"scripts"` section of `package.json`.

---

### Step 5.4: Final compilation check

**Action:** execute shell command

Run a final full build to confirm the entire project compiles without errors:

```
npm run build
```

Expected result: exits with code 0, zero TypeScript errors, `dist/` directory is created or updated.

If this fails, the error is almost certainly in one of the source files created in Stages 3 or 4 — not in this stage's files (`.env.example` is not a TypeScript file). Diagnose and fix the TypeScript error before marking this stage complete.

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `npm run build` | Exit code 0, no TypeScript errors |
| `cat .env.example` | Prints the full env example file with all 7 variables documented |
| `grep -c 'DB_' .env.example` | Prints `5` (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE — 5 occurrences as variable names) |
| `grep -q '\.env' .gitignore && echo 'OK' \|\| echo 'MISSING'` | Prints `OK` |
| `grep -q 'typeorm' package.json && echo 'OK' \|\| echo 'MISSING'` | Prints `OK` |
| `test -f .env && echo 'ERROR: .env exists' \|\| echo 'OK: no .env file'` | Prints `OK: no .env file` (a real `.env` must not exist in the repo) |

### Manual Verification

- [ ] `.env.example` exists at the repo root and is committed to version control (not gitignored).
- [ ] `.env.example` documents all 7 variables: `PORT`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`.
- [ ] Each variable in `.env.example` has a comment explaining what it does and (where applicable) its default value.
- [ ] `.gitignore` contains `.env` (the real secrets file is excluded from git).
- [ ] `.env.example` is NOT in `.gitignore` (the template file is included in git).
- [ ] `package.json` `"scripts"` section contains `"typeorm": "typeorm-ts-node-commonjs"`.
- [ ] No real `.env` file exists at the repo root (developers create their own from the example).

### Artifacts

- [ ] `.env.example` exists at the repo root and is non-empty.
- [ ] `.gitignore` is present and contains `.env`.
- [ ] `package.json` contains the `typeorm` script.
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage adds project configuration files — use `chore` as the commit type.
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
chore: add .env.example with all required environment variables
```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Delete `.env.example`: `rm .env.example`
2. If `.gitignore` was modified, revert it: `git checkout .gitignore`
3. If `package.json` was modified, revert it: `git checkout package.json` and re-run `npm install`
4. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- This stage is primarily verification and file creation — there is no complex logic. If `npm run build` fails in Step 5.4, the root cause is in a previous stage, not here.
- **Do not create a `.env` file** — the `.env.example` is the only file to create. A real `.env` would require actual PostgreSQL credentials and would risk being accidentally committed if `.gitignore` is misconfigured.
- The `.env.example` variable names must exactly match the keys validated by the Joi schema in `src/config/config.module.ts`. If there is any discrepancy (e.g., the schema validates `DATABASE_HOST` but the example shows `DB_HOST`), fix the example to match the schema — the schema is the authoritative source of truth for variable names.