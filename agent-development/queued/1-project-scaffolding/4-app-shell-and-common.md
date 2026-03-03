# Stage 4: App Shell & Common Utilities

**Plan:** `1-project-scaffolding`
**Status:** todo
**Last Updated:** 2026-03-03

---

## Objective

Wire up the application shell by rewriting `src/app.module.ts` to import only `AppConfigModule` and `DatabaseModule` (removing all references to the deleted `AppController` and `AppService`). Update `src/main.ts` to apply a global `/api` prefix, a `ValidationPipe` with strict settings, and the custom `HttpExceptionFilter`. Create three common utility files: the `HttpExceptionFilter` (a catch-all exception filter with a consistent error response shape), the `@EmployeeId()` parameter decorator (extracts the `x-employee-id` request header), and the `PaginatedResponse<T>` interface (a generic pagination wrapper used by future list endpoints). After this stage, the app is fully wired and compilable — it will start correctly once a `.env` file is provided.

---

## Resource Constraints (Blast Radius)

> Only the following files/directories may be accessed or modified during this stage. If a dependency on an unlisted file is discovered mid-stage, **stop and update the manifest** before proceeding.

### Allowed Read Access

| Path | Reason |
|---|---|
| `src/app.module.ts` | Read the current auto-generated content before rewriting |
| `src/main.ts` | Read the current auto-generated content before rewriting |
| `src/config/config.module.ts` | Confirm the exported class name (`AppConfigModule`) to import correctly |
| `src/database/database.module.ts` | Confirm the exported class name (`DatabaseModule`) to import correctly |
| `agent-development/agent-specs/agent-instructions.md` | Coding standards — error handling, NestJS-specific rules |
| `agent-development/agent-specs/architecture-breakdown.md` | Module dependency graph, design patterns |

### Allowed Write Access

| Path | Reason |
|---|---|
| `src/app.module.ts` | Rewrite to import only `AppConfigModule` and `DatabaseModule` |
| `src/main.ts` | Rewrite to set global prefix, ValidationPipe, and HttpExceptionFilter |
| `src/common/filters/http-exception.filter.ts` | New file — catch-all exception filter |
| `src/common/decorators/employee-id.decorator.ts` | New file — `@EmployeeId()` parameter decorator |
| `src/common/interfaces/paginated-response.interface.ts` | New file — generic `PaginatedResponse<T>` interface |

### Forbidden

- Any file or directory not listed above is **out of scope** for this stage.
- Do NOT touch `src/config/` or `src/database/` — those were completed in Stage 3.
- Do NOT create any feature module directories (`src/employees/`, `src/time-entries/`, etc.).
- If a dependency on an unlisted file is discovered, **stop and update the manifest and this stage file** before proceeding.

---

## Prerequisites

- [ ] Stage 3 is marked `done` in `manifest.json`.
- [ ] `npm run build` passes from Stage 3's verification.
- [ ] `src/config/config.module.ts` exports `AppConfigModule`.
- [ ] `src/database/database.module.ts` exports `DatabaseModule`.

---

## Instructions

### Step 4.1: Create the `src/common/` directory structure

**Action:** create directories

```
mkdir -p src/common/filters
mkdir -p src/common/decorators
mkdir -p src/common/interfaces
```

---

### Step 4.2: Create `src/common/filters/http-exception.filter.ts`

**File:** `src/common/filters/http-exception.filter.ts`
**Action:** create

This filter catches ALL exceptions thrown anywhere in the application — both `HttpException` subclasses (e.g., `NotFoundException`, `BadRequestException`) and unexpected errors (e.g., database connection failures, programming errors). For `HttpException` instances it extracts the correct status code and message. For everything else it returns a generic 500 response and logs the real error using `Logger`.

Create the file with the following content exactly:

```typescript
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode: number;
    let message: string;
    let error: string;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
      ) {
        const msg = (exceptionResponse as Record<string, unknown>)['message'];
        message = Array.isArray(msg) ? msg.join(', ') : String(msg);
      } else {
        message = exception.message;
      }
      error = HttpStatus[statusCode] ?? 'Unknown Error';
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Internal Server Error';
      error = 'Internal Server Error';
      this.logger.error(
        `Unexpected error on ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(statusCode).json({
      statusCode,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
```

**Key points:**

- `@Catch()` with no arguments — this is critical. It registers the filter as a global catch-all. Using `@Catch(HttpException)` would miss unexpected runtime errors and let them bubble up unhandled.
- `exception: unknown` — the parameter is typed as `unknown` (not `any`), in compliance with the project's strict TypeScript standards. The `instanceof` checks narrow the type safely.
- For `HttpException` instances, `getResponse()` may return either a string or an object. When the `ValidationPipe` rejects a request, the response is an object with a `message` array (one entry per validation failure). The filter joins these into a single comma-separated string. This gives the client a clear summary of all validation errors in one field.
- For non-`HttpException` errors, the filter logs the **full stack trace** internally (so engineers can diagnose the issue), but returns only a generic message to the client (no stack traces, no internal error detail exposed publicly).
- `HttpStatus[statusCode]` — TypeORM uses the `HttpStatus` enum from `@nestjs/common` as a reverse-lookup to get the human-readable status text (e.g., `HttpStatus[404]` → `"NOT_FOUND"`). This is formatted into a readable string for the `error` field.
- The response shape `{ statusCode, message, error, timestamp, path }` is the consistent contract used by every error response in the application.

---

### Step 4.3: Create `src/common/decorators/employee-id.decorator.ts`

**File:** `src/common/decorators/employee-id.decorator.ts`
**Action:** create

This decorator extracts the `x-employee-id` header from the incoming HTTP request and returns it as a `string`. If the header is absent, it returns `undefined`. Future feature controllers use `@EmployeeId()` as a parameter decorator instead of accessing the request object directly.

Create the file with the following content exactly:

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const EmployeeId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const value = request.headers['x-employee-id'];
    return Array.isArray(value) ? value[0] : value || undefined;
  },
);
```

**Key points:**

- `_data: unknown` — the `_data` parameter receives any argument passed to `@EmployeeId(someArg)`. This decorator does not use it, hence the underscore prefix. Typing it as `unknown` (not `any`) satisfies strict mode.
- `request.headers['x-employee-id']` — HTTP header names are lowercased by Express. The header `X-Employee-Id` sent by clients becomes `x-employee-id` on the request object.
- `Array.isArray(value) ? value[0] : value || undefined` — Express types the header value as `string | string[] | undefined`. If the client sends the header multiple times, Express may represent it as an array; in that case, the first value is used. The `|| undefined` normalizes an empty string `''` to `undefined` (an empty header is treated as absent).
- The decorator returns `string | undefined` — it does NOT throw or return an error if the header is missing. Guard-level validation (ensuring the employee exists) is the responsibility of individual feature modules.

---

### Step 4.4: Create `src/common/interfaces/paginated-response.interface.ts`

**File:** `src/common/interfaces/paginated-response.interface.ts`
**Action:** create

This interface defines the standard shape for paginated list responses used by future list endpoints (e.g., time entry history). It is defined here — in the `common/` module — so all feature modules can import it from a single location.

Create the file with the following content exactly:

```typescript
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
```

**Key points:**

- `data: T[]` — the array of items for the current page.
- `total: number` — the total number of items across all pages (used by clients to compute total page count).
- `page: number` — the current page number (1-based convention used by this project).
- `limit: number` — the number of items per page.
- This interface is not used in this task but is referenced by future modules (time entries history endpoint). Defining it now establishes the contract.

---

### Step 4.5: Rewrite `src/app.module.ts`

**File:** `src/app.module.ts`
**Action:** modify (full rewrite)

The auto-generated `app.module.ts` from `nest new` imports `AppController` and `AppService`, both of which were deleted in Stage 1. It must be replaced with a clean module that imports only `AppConfigModule` and `DatabaseModule`.

Replace the entire content of `src/app.module.ts` with the following:

```typescript
import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [AppConfigModule, DatabaseModule],
})
export class AppModule {}
```

**Key points:**

- `imports: [AppConfigModule, DatabaseModule]` — the only two modules registered at the root level for this task. Future feature modules (`EmployeesModule`, `TimeEntriesModule`, `WorkingHoursModule`) will be added here in subsequent tasks.
- No `controllers: []` and no `providers: []` arrays — there is no root controller or root service. Omitting empty arrays keeps the module declaration clean.
- The import path for `AppConfigModule` is `'./config/config.module'` — this references the class exported in Stage 3.

---

### Step 4.6: Rewrite `src/main.ts`

**File:** `src/main.ts`
**Action:** modify (full rewrite)

The auto-generated `main.ts` bootstraps the app but does not set up the global prefix, validation pipe, or exception filter. Replace the entire content with the following:

```typescript
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port') ?? 3000;

  await app.listen(port);

  Logger.log(`Application is running on port ${port}`, 'Bootstrap');
}

void bootstrap();
```

**Key points:**

- `app.setGlobalPrefix('api')` — all endpoints in the application will be served under `/api`. For example, a future `POST /clock-in` endpoint will be accessible as `POST /api/clock-in`.
- `ValidationPipe` options:
  - `whitelist: true` — strips any request body properties that are not declared in the DTO class. This silently removes unexpected fields rather than erroring.
  - `forbidNonWhitelisted: true` — combined with `whitelist: true`, this causes the pipe to throw a `400 Bad Request` if the client sends any property not in the DTO. This is the behavior required by the task (confirming `forbidNonWhitelisted` is active).
  - `transform: true` — automatically transforms plain JSON objects to DTO class instances (enabling `class-transformer` decorators) and transforms primitive types (e.g., query params arrive as strings; `transform: true` converts them to the declared TypeScript type in the DTO).
- `app.useGlobalFilters(new HttpExceptionFilter())` — registers the catch-all filter globally. Note: `new HttpExceptionFilter()` is instantiated directly here because global filters registered via `useGlobalFilters()` are outside the NestJS DI container scope. This is consistent with NestJS's design — it is the recommended pattern when the filter does not need injected services (the `Logger` used in the filter is a static instance, not injected).
- `app.get(ConfigService)` — retrieves the `ConfigService` instance from the application context after the DI container is initialized. This is the correct way to read config values in `main.ts` (before the app starts listening). Since `AppConfigModule` uses `isGlobal: true`, `ConfigService` is available without needing to specify a module context.
- `configService.get<number>('port') ?? 3000` — reads the `port` key as mapped by the `configuration.ts` factory (not the raw `PORT` env var). The `?? 3000` is a safety fallback but should never be reached in practice since Joi provides a default of `3000` for `PORT`.
- `void bootstrap()` — calling `bootstrap()` returns a Promise. Using `void` instead of `bootstrap().catch(...)` is acceptable in the entry point but suppresses unhandled rejection warnings. Some project conventions prefer `bootstrap().catch(console.error)` — either is fine, but `void bootstrap()` is used here for simplicity.

---

## Verification

### Automated Checks

| Command | Expected Result |
|---|---|
| `npm run build` | Exit code 0, zero TypeScript errors |
| `npm test` | All tests pass (only the scaffold's default `AppModule` test or no tests since the controller spec was deleted) |
| `ls src/common/filters/` | Lists `http-exception.filter.ts` |
| `ls src/common/decorators/` | Lists `employee-id.decorator.ts` |
| `ls src/common/interfaces/` | Lists `paginated-response.interface.ts` |

### Manual Verification

- [ ] `src/app.module.ts` imports `AppConfigModule` and `DatabaseModule` only — no `AppController` or `AppService` references.
- [ ] `src/main.ts` calls `app.setGlobalPrefix('api')`, `app.useGlobalPipes(new ValidationPipe({...}))`, and `app.useGlobalFilters(new HttpExceptionFilter())`.
- [ ] `HttpExceptionFilter` uses `@Catch()` with no arguments (catches all exceptions).
- [ ] `HttpExceptionFilter` returns `{ statusCode, message, error, timestamp, path }` for all error responses.
- [ ] `HttpExceptionFilter` logs unexpected (non-`HttpException`) errors using `this.logger.error(...)` and returns a generic 500 response with no stack trace.
- [ ] `EmployeeId` decorator uses `createParamDecorator` and returns `string | undefined`.
- [ ] `PaginatedResponse<T>` interface has `data: T[]`, `total: number`, `page: number`, `limit: number`.
- [ ] No `any` types are used in any of the new files.

### Artifacts

- [ ] `src/app.module.ts` exists and imports `AppConfigModule` and `DatabaseModule`.
- [ ] `src/main.ts` exists and applies the global prefix, ValidationPipe, and HttpExceptionFilter.
- [ ] `src/common/filters/http-exception.filter.ts` exists and is non-empty.
- [ ] `src/common/decorators/employee-id.decorator.ts` exists and is non-empty.
- [ ] `src/common/interfaces/paginated-response.interface.ts` exists and is non-empty.
- [ ] No modifications were made outside the blast radius.

---

## Commit

After all verification checks pass and `manifest.json` has been updated for this stage:

1. Stage all changes from this stage (including the `manifest.json` update).
2. Commit using Conventional Commits format.
3. This stage wires up the application shell and adds reusable utilities — use `feat` as the commit type.
4. Include the ticket ID if one was detected in the branch name.
5. See `agent-development/agent-specs/git-workflow.md` for the full commit message format.

**Suggested commit message:**
```
feat(app): wire app shell with global prefix, ValidationPipe, HttpExceptionFilter, and common utilities
```

---

## Rollback Plan

If this stage fails or must be reverted:

1. Revert `src/app.module.ts` to Stage 1's cleaned-up version: `git checkout src/app.module.ts`
2. Revert `src/main.ts` to Stage 1's generated version: `git checkout src/main.ts`
3. Delete `src/common/`: `rm -rf src/common/`
4. Set this stage's `status` to `failed` in `manifest.json`.

---

## Notes

- **`app.get(ConfigService)` in `main.ts`** — this pattern retrieves a provider from the DI container after `NestFactory.create()` has initialized it. It is the correct and idiomatic way to read config values in the bootstrap function. Do NOT call `app.get(ConfigService)` before `NestFactory.create()` completes.
- **`ValidationPipe` vs. per-route pipes** — the global pipe registered here applies to ALL routes application-wide. Feature controllers must NOT register their own `ValidationPipe` instances — that would create double validation. The global registration here is the single source of truth.
- **`useGlobalFilters` vs. `APP_FILTER`** — there are two ways to register a global filter in NestJS: `app.useGlobalFilters(new Filter())` in `main.ts` (used here), or registering an `APP_FILTER` provider in `AppModule`. The difference is that `APP_FILTER` providers participate in the DI container (so the filter can have injected dependencies), while `useGlobalFilters` does not. Since `HttpExceptionFilter` only uses a static `Logger` instance (not injected), `useGlobalFilters` is the simpler and correct choice here.
- **`HttpStatus[statusCode]` reverse lookup** — `HttpStatus` is a numeric enum in NestJS/TypeScript. Accessing `HttpStatus[404]` returns the string key `"NOT_FOUND"`. This is used to populate the `error` field of the response. Note that this produces SCREAMING_SNAKE_CASE values (e.g., `"NOT_FOUND"`, `"INTERNAL_SERVER_ERROR"`). If a more human-readable format is preferred (e.g., `"Not Found"`), the error string can be derived from `exception.message` for `HttpException` instances or hardcoded for 500s. Either format is acceptable — the current implementation uses the enum reverse-lookup for consistency.