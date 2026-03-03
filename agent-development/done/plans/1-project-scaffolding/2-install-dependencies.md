# Stage 2: Production Dependencies Installation

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Install all required production dependencies that are not included in the default NestJS scaffold: `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `pg`, `joi`, `class-validator`, and `class-transformer`. Add the `typeorm` npm script to `package.json` to enable TypeORM CLI-driven migrations. Verify the project still compiles cleanly after the new packages are installed.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `package.json` | Read current scripts and dependencies before modifying |

### Allowed Write Access

| Path | Reason |
|---|---|
| `package.json` | Add `typeorm` npm script; updated automatically by `npm install` with new dependencies |
| `package-lock.json` | Updated automatically by `npm install` |
| `node_modules/` | Populated by `npm install` |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT touch any `src/` files — source code changes happen in Stages 3 and 4.
- Do NOT touch `tsconfig.json`, `nest-cli.json`, or any other config files — those were handled in Stage 1.
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 1 is marked `done` in `manifest.json`.
- [ ] `package.json` exists at the repo root (created by `nest new` in Stage 1).
- [ ] `npm run build` passes from Stage 1's verification.

---

## Instructions

### Step 2.1: Install production dependencies

**Action:** execute shell command

From the **repo root**, run:

```
npm install @nestjs/config @nestjs/typeorm typeorm pg joi class-validator class-transformer
```

This installs all seven packages as regular (production) dependencies and adds them to the `dependencies` section of `package.json`.

**What each package provides:**

| Package | Purpose |
|---|---|
| `@nestjs/config` | NestJS wrapper for environment-variable loading; provides `ConfigModule` and `ConfigService` |
| `@nestjs/typeorm` | NestJS integration for TypeORM; provides `TypeOrmModule` with `forRoot`/`forRootAsync`/`forFeature` |
| `typeorm` | The core ORM library; provides entities, repositories, migrations, and the CLI |
| `pg` | PostgreSQL driver for Node.js; TypeORM requires this at runtime for all Postgres connections |
| `joi` | Schema validation library; used by `ConfigModule` to validate environment variables at startup |
| `class-validator` | Decorator-based validation for TypeScript classes; used by `ValidationPipe` on DTOs |
| `class-transformer` | Decorator-based serialization/deserialization for TypeScript classes; required alongside `class-validator` for the `transform: true` option on `ValidationPipe` |

Wait for the command to complete. npm will update both `package.json` and `package-lock.json`.

---

### Step 2.2: Add the `typeorm` npm script

**File:** `package.json`
**Action:** modify

Open `package.json` and locate the `"scripts"` section. Add the following entry:

```json
"typeorm": "typeorm-ts-node-commonjs"
```

The `scripts` section should look similar to this after the addition (exact existing scripts may vary slightly from what `nest new` generated, but the new `typeorm` entry must be present):

```json
"scripts": {
  "build": "nest build",
  "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
  "start": "nest start",
  "start:dev": "nest start --watch",
  "start:debug": "nest start --debug --watch",
  "start:prod": "node dist/main",
  "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
  "test": "jest",
  "test:watch": "jest --watch",
  "test:cov": "jest --coverage",
  "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
  "test:e2e": "jest --config ./test/jest-e2e.json",
  "typeorm": "typeorm-ts-node-commonjs"
}
```

The `typeorm` script enables running TypeORM CLI commands via npm — for example:

- `npm run typeorm migration:generate -- -d src/database/data-source.ts src/database/migrations/MyMigration` — generate a new migration
- `npm run typeorm migration:run -- -d src/database/data-source.ts` — run pending migrations
- `npm run typeorm migration:revert -- -d src/database/data-source.ts` — revert the last migration

> **Note:** A `data-source.ts` file for the TypeORM CLI will be needed by future migration tasks. It is NOT created in this task — the `typeorm` script entry is added here so the script name is in place for when that file is created.

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `npm run build` | Exit code 0, no TypeScript errors |
| `cat package.json \| grep typeorm` | Prints the `"typeorm": "typeorm-ts-node-commonjs"` line under `scripts` |
| `ls node_modules \| grep -E "^(pg|joi|typeorm)$"` | Lists `joi`, `pg`, `typeorm` (confirms packages installed) |

### Manual Verification

- [ ] `package.json` `"dependencies"` section includes `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `pg`, `joi`, `class-validator`, and `class-transformer`.
- [ ] `package.json` `"scripts"` section includes `"typeorm": "typeorm-ts-node-commonjs"`.
- [ ] No `src/` files were modified.

### Artifacts

- [ ] `package.json` is updated with the seven new dependencies and the `typeorm` script.
- [ ] `package-lock.json` reflects the newly installed packages.
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage installs dependencies and adds a build script — use `chore` as the commit type.
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
chore: install production dependencies and add typeorm npm script
```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Revert `package.json` to its Stage 1 state: `git checkout package.json`
2. Re-run `npm install` to restore `node_modules/` to the Stage 1 state: `npm install`
3. The `package-lock.json` will also revert once `npm install` completes.
4. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- `class-validator` and `class-transformer` are listed as `peerDependencies` in some NestJS packages. Installing them explicitly as direct dependencies (as done here) is the correct approach — it makes the version pinned and explicit rather than relying on transitive resolution.
- The `typeorm-ts-node-commonjs` binary (used in the `typeorm` script) is provided by the `typeorm` package itself and does not require a separate installation. It is a TypeORM CLI wrapper that supports running TypeScript files directly via `ts-node` using CommonJS module resolution.