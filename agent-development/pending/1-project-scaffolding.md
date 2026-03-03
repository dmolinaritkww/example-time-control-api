# Task 1: Project Scaffolding

## Goal

Bootstrap the NestJS application from scratch: scaffold the project with `nest new`, install all required dependencies, wire up the `config` module with Joi validation, set up the TypeORM `database` module, configure the global `ValidationPipe` and HTTP exception filter, create the `@EmployeeId()` decorator, and produce a `.env.example` that documents every required environment variable. The result should be a runnable NestJS application that connects to PostgreSQL and rejects bad requests out of the box — with zero feature endpoints yet.

## Context

This is the first task in the project. No source code exists yet. Every subsequent task (employees module, time-entries module, working-hours module) depends on the foundation laid here: the NestJS app shell, the config system, and the database connection. Getting these right now prevents rework later.

The architecture decisions driving this task are documented in `agent-development/agent-specs/architecture-breakdown.md`:
- **NestJS 10** with **TypeScript 5.x in strict mode**
- **TypeORM** (`@nestjs/typeorm`) against **PostgreSQL 16**
- **`@nestjs/config`** + **Joi** for environment-variable validation at startup
- **`class-validator`** + **`class-transformer`** for DTO validation via the global `ValidationPipe`
- A global HTTP exception filter for consistent error response shape
- A custom `@EmployeeId()` parameter decorator that extracts the `x-employee-id` request header (used by all feature controllers)

No Docker setup is included in this task — that is deferred to a future task. The app assumes a locally-running or externally-hosted PostgreSQL instance whose connection details come from environment variables.

## Requirements

- `nest new time-control-api` is used to scaffold the project with **npm** as the package manager. The generated boilerplate files (`app.controller.ts`, `app.controller.spec.ts`, `app.service.ts`) are removed — the app shell is minimal.
- All required production dependencies are installed: `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `pg`, `joi`, `class-validator`, `class-transformer`.
- TypeScript is configured in strict mode (`strict: true`) in `tsconfig.json`. `strictNullChecks`, `noImplicitAny`, and `strictPropertyInitialization` must all be enabled (they are implied by `strict: true` but should not be overridden to `false`).
- A `src/config/` module is created with:
  - `configuration.ts`: a factory function that maps `process.env` keys to a typed config object.
  - `config.module.ts`: registers `ConfigModule.forRoot()` as a **global** module with `isGlobal: true`, loads `configuration.ts`, and validates the environment with a Joi schema. The app must **fail fast** at startup if any required variable is missing or invalid.
- A `src/database/` module is created with:
  - `database.module.ts`: configures `TypeOrmModule.forRootAsync()`, reads connection parameters from `ConfigService`, and sets `synchronize: false` unconditionally (migrations are always used).
  - A `src/database/migrations/` directory is created (empty, with a `.gitkeep`).
- `src/app.module.ts` imports `ConfigModule` (via `src/config/config.module.ts`) and `DatabaseModule`. The auto-generated `AppController` and `AppService` are removed from this file.
- `src/main.ts` applies the following globally:
  - `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
  - The custom `HttpExceptionFilter` (see below).
  - `app.setGlobalPrefix('api')` so all endpoints are served under `/api`.
- A `src/common/filters/http-exception.filter.ts` is created implementing `ExceptionFilter`. It must:
  - Catch all exceptions (both `HttpException` subclasses and unexpected errors).
  - Return a consistent JSON shape for all error responses: `{ statusCode, message, error, timestamp, path }`.
  - Return `500 Internal Server Error` with a generic message (no stack trace, no internal error detail) for non-`HttpException` errors.
  - Log unexpected errors using the NestJS `Logger`.
- A `src/common/decorators/employee-id.decorator.ts` is created. It exports a `@EmployeeId()` parameter decorator that extracts the `x-employee-id` header from the incoming request and returns it as a `string`. If the header is absent or empty, it returns `undefined` (guard-level validation is deferred to feature modules).
- A `src/common/interfaces/paginated-response.interface.ts` is created defining a generic `PaginatedResponse<T>` interface with `data: T[]`, `total: number`, `page: number`, and `limit: number` fields. This is not used yet but is referenced by future modules.
- A `.env.example` file is created at the project root documenting all required environment variables with placeholder values and inline comments explaining each one.
- A `.gitignore` is confirmed to include `.env` (NestJS scaffold includes this by default; verify it is present).
- `README.md` is replaced with a project-specific one covering: what the project is, prerequisites (Node 20, PostgreSQL 16), setup steps (`cp .env.example .env`, `npm install`, `npm run start:dev`), and available npm scripts.
- `agent-development/agent-specs/architecture-breakdown.md` is updated to reflect actual (no longer proposed) state of the directories and files created in this task.

## Implementation Details

1. **Scaffolding (`nest new`):**
   - Run `nest new time-control-api --package-manager npm --skip-git` from the project root. This produces the standard NestJS directory structure inside a `time-control-api/` subdirectory. **However**, because the SDD files must live at the project root, the contents of `time-control-api/` should be moved up to the project root (i.e., `src/`, `package.json`, `tsconfig.json`, etc. live alongside `agent-development/` and `user-development/`). The inner `time-control-api/` directory is then deleted.
   - After moving, delete `src/app.controller.ts`, `src/app.controller.spec.ts`, and `src/app.service.ts` — the app module will not have a root controller or service.

2. **Environment Variables (`.env.example`):**
   The following variables must be documented. The Joi schema in `configuration.ts` must validate all of them:
   ```
   # Application
   PORT=3000

   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=postgres
   DB_DATABASE=time_control

   # Node environment — controls synchronize flag messaging and log verbosity
   NODE_ENV=development
   ```
   `PORT` defaults to `3000` (Joi `.default(3000)`). `DB_PORT` defaults to `5432`. `NODE_ENV` defaults to `development`. All `DB_*` variables are required with no default.

3. **`src/config/configuration.ts`:**
   Export a default factory function returning a typed object. Example shape:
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
   The Joi validation schema must be defined in `config.module.ts` (not inline in the factory) and must use `Joi.object({ ... })` with `.required()` on all `DB_*` variables.

4. **`src/database/database.module.ts`:**
   Use `TypeOrmModule.forRootAsync` with a `useFactory` that reads from `ConfigService`. Set:
   - `type: 'postgres'`
   - `host`, `port`, `username`, `password`, `database` from config
   - `entities: [__dirname + '/../**/*.entity{.ts,.js}']` — glob pattern picks up all entity files automatically as modules are added
   - `migrations: [__dirname + '/migrations/*{.ts,.js}']`
   - `synchronize: false` — always
   - `logging: configService.get('nodeEnv') === 'development'` — only log SQL in dev

5. **`src/common/filters/http-exception.filter.ts`:**
   The filter must be decorated with `@Catch()` (no argument — catches everything). The response shape must be:
   ```typescript
   {
     statusCode: number;   // HTTP status code
     message: string;      // Human-readable message safe to return to client
     error: string;        // HTTP status text (e.g., "Not Found")
     timestamp: string;    // ISO 8601 UTC timestamp
     path: string;         // Request URL path
   }
   ```
   For `HttpException` instances, extract `statusCode` and `message` from the exception. For all other errors, use `500` / `"Internal Server Error"` / `"Internal Server Error"` and log the actual error with `this.logger.error(...)`.

6. **`src/common/decorators/employee-id.decorator.ts`:**
   Use NestJS's `createParamDecorator`:
   ```typescript
   export const EmployeeId = createParamDecorator(
     (_data: unknown, ctx: ExecutionContext): string | undefined => {
       const request = ctx.switchToHttp().getRequest<Request>();
       const value = request.headers['x-employee-id'];
       return Array.isArray(value) ? value[0] : value || undefined;
     },
   );
   ```

7. **`src/app.module.ts` (final form):**
   Should import only `ConfigModule` (from `src/config/config.module.ts`) and `DatabaseModule` (from `src/database/database.module.ts`). No controllers, no providers beyond what NestJS injects automatically.

8. **`src/main.ts` (final form):**
   ```typescript
   const app = await NestFactory.create(AppModule);
   app.setGlobalPrefix('api');
   app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
   app.useGlobalFilters(new HttpExceptionFilter());
   const port = app.get(ConfigService).get<number>('port') ?? 3000;
   await app.listen(port);
   ```
   Use `Logger.log(...)` to print the port the app is listening on.

9. **TypeORM CLI configuration:**
   Add a `typeorm` npm script to `package.json` that invokes the TypeORM CLI via `ts-node`:
   ```json
   "typeorm": "typeorm-ts-node-commonjs"
   ```
   This enables `npm run typeorm migration:generate` and `npm run typeorm migration:run` for future migration work.

## Deliverables

- [ ] `package.json` with all production and dev dependencies installed, and the `typeorm` script added
- [ ] `tsconfig.json` with `strict: true` enabled and no strictness overrides
- [ ] `tsconfig.build.json` excluding test and spec files from the build
- [ ] `nest-cli.json` as generated by `nest new`
- [ ] `src/main.ts` — bootstraps app with global prefix, ValidationPipe, and HttpExceptionFilter
- [ ] `src/app.module.ts` — imports ConfigModule and DatabaseModule only (no root controller/service)
- [ ] `src/config/configuration.ts` — typed config factory function
- [ ] `src/config/config.module.ts` — global ConfigModule with Joi validation schema
- [ ] `src/database/database.module.ts` — TypeORM async configuration reading from ConfigService
- [ ] `src/database/migrations/.gitkeep` — empty migrations directory tracked by git
- [ ] `src/common/filters/http-exception.filter.ts` — global exception filter with consistent `{ statusCode, message, error, timestamp, path }` response shape
- [ ] `src/common/decorators/employee-id.decorator.ts` — `@EmployeeId()` parameter decorator
- [ ] `src/common/interfaces/paginated-response.interface.ts` — generic `PaginatedResponse<T>` interface
- [ ] `.env.example` — documents all required environment variables with placeholder values and comments
- [ ] `.gitignore` — confirms `.env` is ignored
- [ ] `README.md` — project-specific: description, prerequisites, setup steps, npm scripts reference
- [ ] `agent-development/agent-specs/architecture-breakdown.md` — updated to reflect actual implemented structure (remove PROPOSED status, update last-updated date, confirm directory tree matches what was built)

## Agent Checklist

- [ ] `npm run build` exits with code 0 and zero TypeScript errors
- [ ] `npm test` passes (the scaffold's default test suite, or no failures if the generated `AppController` spec was deleted alongside the controller)
- [ ] `npm run start:dev` starts the application without crashing (a running PostgreSQL instance configured via `.env` is required for this check; if unavailable, confirm that the startup error is a database connection error — not a code/config error)
- [ ] Joi validation is confirmed to work: temporarily remove a required `DB_*` variable from `.env` and verify the app refuses to start with a descriptive validation error, then restore the variable
- [ ] `POST /api/anything` with an unexpected JSON body field returns a `400` response (confirming `forbidNonWhitelisted` is active on the global ValidationPipe)
- [ ] A request with no `x-employee-id` header to any future endpoint will receive `undefined` from `@EmployeeId()` — confirm the decorator compiles and is importable (no type errors)
- [ ] `.env` is not committed (confirm `.gitignore` excludes it)
- [ ] Update `agent-development/agent-specs/architecture-breakdown.md`: remove the PROPOSED status banner, update the "Last updated" line to the current date and task number, and confirm the directory tree matches the files actually created
- [ ] Update `README.md` with setup and development instructions as described in Requirements