# Stage 3: Config Module & Database Module

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Create the `src/config/` module (typed config factory + global ConfigModule with Joi validation) and the `src/database/` module (TypeORM async configuration reading from ConfigService). These two modules form the foundational infrastructure that every subsequent feature module depends on: the config module ensures the app fails fast if environment variables are missing or invalid, and the database module establishes the PostgreSQL connection pool using those validated config values.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `package.json` | Confirm installed packages are available before importing them |
| `tsconfig.json` | Confirm compiler options (paths, module resolution) before writing TypeScript |
| `agent-development/agent-specs/architecture-breakdown.md` | Reference for module structure and design patterns |
| `agent-development/agent-specs/agent-instructions.md` | Coding standards — strict TypeScript, NestJS-specific dos/don'ts |

### Allowed Write Access

| Path | Reason |
|---|---|
| `src/config/configuration.ts` | New file — typed config factory function |
| `src/config/config.module.ts` | New file — global ConfigModule with Joi validation schema |
| `src/database/database.module.ts` | New file — TypeORM async module configuration |
| `src/database/migrations/.gitkeep` | New file — tracks the empty migrations directory in git |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT modify `src/app.module.ts` or `src/main.ts` — those are wired up in Stage 4.
- Do NOT modify `package.json`, `tsconfig.json`, or any config file at the repo root.
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 2 is marked `done` in `manifest.json`.
- [ ] `npm run build` passes from Stage 2's verification.
- [ ] All seven production dependencies from Stage 2 are present in `package.json` (`@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `pg`, `joi`, `class-validator`, `class-transformer`).

---

## Instructions

### Step 3.1: Create the `src/config/` directory

**Action:** create directory

Create the directory `src/config/` at the repo root. This directory will hold the config factory function and the config module registration.

```
mkdir src/config
```

---

### Step 3.2: Create `src/config/configuration.ts`

**File:** `src/config/configuration.ts`
**Action:** create

This file exports a default factory function that reads raw `process.env` values and returns a strongly-typed configuration object. The `ConfigModule` loads this factory at startup, after Joi validation has run, so the factory can safely assume that required variables are present.

Create the file with the following content exactly:

```typescript
export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  database: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  },
});
```

**Key points:**
- The return type is inferred by TypeScript from the object shape — no explicit type annotation is needed on the function.
- `parseInt` is used with a radix of `10` for all numeric env vars to avoid octal-parsing edge cases.
- The `database` sub-object maps one-to-one to TypeORM's connection parameters — `host`, `port`, `username`, `password`, `database`.
- This factory does NOT perform its own validation — Joi validation is the responsibility of `config.module.ts`.

---

### Step 3.3: Create `src/config/config.module.ts`

**File:** `src/config/config.module.ts`
**Action:** create

This file registers `ConfigModule.forRoot()` as a global NestJS module. It loads the typed configuration factory, validates all required environment variables with a Joi schema at startup, and makes `ConfigService` available across the entire application without needing to import `ConfigModule` in every feature module.

Create the file with the following content exactly:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import configuration from './configuration';

const validationSchema = Joi.object({
  PORT: Joi.number().default(3000),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_DATABASE: Joi.string().required(),
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
    }),
  ],
})
export class ConfigModule_ {}
```

**Wait — there is a naming conflict.** The NestJS `ConfigModule` from `@nestjs/config` and the local module class would collide if both are named `ConfigModule`. Use a distinct name for the local class. The standard convention in NestJS projects is to name the local wrapper class after what it provides, not the class it imports. Use the following content instead:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import configuration from './configuration';

const validationSchema = Joi.object({
  PORT: Joi.number().default(3000),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_DATABASE: Joi.string().required(),
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        abortEarly: true,
      },
    }),
  ],
})
export class AppConfigModule {}
```

**Key points:**

- `isGlobal: true` — makes `ConfigService` available application-wide without importing this module in every feature module. Only `AppModule` needs to import `AppConfigModule`.
- `load: [configuration]` — registers the typed factory from Step 3.2. `ConfigService.get('database.host')` etc. will return the mapped values.
- `validationSchema` — a Joi object schema that validates the **raw `process.env`** values (not the mapped config object). Joi validates the raw strings before the factory function runs.
  - `PORT`, `DB_PORT`, `NODE_ENV` have `.default()` values — the app starts even if they are absent from `.env`.
  - `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` are `.required()` — the app will **refuse to start** with a descriptive error if any of these are missing.
- `validationOptions: { abortEarly: true }` — stop at the first validation error and report it clearly. This produces a cleaner startup error message when multiple variables are missing.
- The class is named `AppConfigModule` to avoid a name collision with the imported `ConfigModule` from `@nestjs/config`.

> **Note on `import * as Joi from 'joi'`:** Joi does not have a default export — it must be imported with `import * as Joi`. Using `import Joi from 'joi'` will fail at compile time or produce a runtime error. Always use the namespace import form.

---

### Step 3.4: Create the `src/database/` directory

**Action:** create directory

```
mkdir src/database
mkdir src/database/migrations
```

---

### Step 3.5: Create `src/database/migrations/.gitkeep`

**File:** `src/database/migrations/.gitkeep`
**Action:** create

Create an empty `.gitkeep` file so that the `migrations/` directory is tracked by git even though it currently contains no migration files:

```
touch src/database/migrations/.gitkeep
```

This is a git convention — git does not track empty directories. The `.gitkeep` file serves as a placeholder. It must remain empty.

---

### Step 3.6: Create `src/database/database.module.ts`

**File:** `src/database/database.module.ts`
**Action:** create

This file configures TypeORM to connect to PostgreSQL by reading connection parameters from `ConfigService`. It uses `TypeOrmModule.forRootAsync()` (the async form) so that the configuration is resolved after `ConfigService` is initialized from the validated environment variables.

Create the file with the following content exactly:

```typescript
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.database'),
        entities: [__dirname + '/../**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        synchronize: false,
        logging: configService.get<string>('nodeEnv') === 'development',
      }),
    }),
  ],
})
export class DatabaseModule {}
```

**Key points:**

- `TypeOrmModule.forRootAsync()` — the async variant is required because `ConfigService` is itself an injectable provider. The synchronous `forRoot()` cannot receive injected dependencies.
- `inject: [ConfigService]` — tells NestJS to resolve `ConfigService` and pass it as the first argument to `useFactory`.
- `entities: [__dirname + '/../**/*.entity{.ts,.js}']` — a glob pattern that automatically discovers all entity files across all feature modules as they are added. The pattern resolves relative to the `database/` directory, traversing up one level (`..`) and then into any subdirectory. This means no manual entity registration is required as new modules are added.
- `migrations: [__dirname + '/migrations/*{.ts,.js}']` — points to the `src/database/migrations/` directory where all migration files will live.
- `synchronize: false` — **unconditionally false**. TypeORM's `synchronize: true` automatically alters the database schema to match entity definitions. This is dangerous in any environment — it can silently drop columns and data. All schema changes must go through explicit migrations.
- `logging: configService.get<string>('nodeEnv') === 'development'` — enables SQL query logging only in the development environment. This avoids log noise in production while preserving visibility during local development.

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `npm run build` | Exit code 0, no TypeScript errors |
| `ls src/config/` | Lists `configuration.ts` and `config.module.ts` |
| `ls src/database/` | Lists `database.module.ts` and `migrations/` |
| `ls src/database/migrations/` | Lists `.gitkeep` |

### Manual Verification

- [ ] `src/config/configuration.ts` is a default-exported factory function returning an object with `port`, `nodeEnv`, and `database` fields.
- [ ] `src/config/config.module.ts` defines a Joi schema with `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` as `.required()` and `PORT`, `DB_PORT`, `NODE_ENV` with `.default()` values.
- [ ] `src/config/config.module.ts` uses `isGlobal: true` in `ConfigModule.forRoot()`.
- [ ] `src/database/database.module.ts` uses `TypeOrmModule.forRootAsync()` (not `forRoot()`).
- [ ] `src/database/database.module.ts` has `synchronize: false` — never `true`, not conditional.
- [ ] `src/database/migrations/.gitkeep` exists and is empty.
- [ ] No `src/app.module.ts` changes were made (that happens in Stage 4).

### Artifacts

- [ ] `src/config/configuration.ts` exists and is non-empty.
- [ ] `src/config/config.module.ts` exists and is non-empty.
- [ ] `src/database/database.module.ts` exists and is non-empty.
- [ ] `src/database/migrations/.gitkeep` exists (may be empty).
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage adds infrastructure modules — use `feat` as the commit type (new capabilities are being added).
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
feat(config): add global config module with Joi validation and TypeORM database module
```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Delete `src/config/`: `rm -rf src/config/`
2. Delete `src/database/`: `rm -rf src/database/`
3. `src/app.module.ts` was not modified in this stage — no revert needed there.
4. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- **Joi import syntax** — always use `import * as Joi from 'joi'`. Joi is a CommonJS module and does not have a default export. Using `import Joi from 'joi'` may compile but will produce a `TypeError: Joi.object is not a function` runtime error.
- **`AppConfigModule` naming** — the local wrapper is named `AppConfigModule` to avoid a naming collision with the imported `ConfigModule` from `@nestjs/config`. When `AppModule` imports this class, it should be imported as `AppConfigModule`.
- **`configService.get()` dot notation** — accessing nested config values uses dot notation (e.g., `'database.host'`). This works because `ConfigModule.forRoot({ load: [configuration] })` maps the factory's return value into a flat namespace where nested keys are accessed with dots.
- **`synchronize: false` is non-negotiable** — the task request, `agent-instructions.md`, and `architecture-breakdown.md` all explicitly require this. Do not add any conditional logic that sets it to `true`, even for development environments. All schema changes go through migrations.