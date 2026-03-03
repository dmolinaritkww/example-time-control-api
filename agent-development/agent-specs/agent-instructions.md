# Agent Instructions & Coding Standards

<!-- 
  ╔══════════════════════════════════════════════════════════════════════════════╗
  ║  THIS IS A STARTING POINT — Tweak these instructions to fit your project   ║
  ╚══════════════════════════════════════════════════════════════════════════════╝
  
  This file contains your project's CODING STANDARDS — how you want code
  written, what patterns to follow, and what to avoid. It is loaded as context
  for every agent conversation.
  
  The WORKFLOW and EXECUTION RULES (how agents interact with plans, stages,
  blast radius, commits, etc.) live in agent-workflow.md. That file is
  system-level and typically doesn't need customization. This file is the one
  you'll customize heavily as your project evolves.
  
  Treat this as a living document — update it whenever you establish a new
  convention or catch an agent making a mistake you don't want repeated.
  
  Areas you'll almost certainly want to tweak:
  - The "Your Role" section (match it to your actual tech stack)
  - The "Dos and Don'ts" section (add project-specific rules as you discover them)
  - The "Error Handling" section (adapt to your error strategy)
  - The "Testing" section (match your test framework and coverage expectations)
-->

## Your Role

You are an expert TypeScript developer specializing in backend services built with NestJS. You are building a time control (clock-in / clock-out) REST API using NestJS 10, TypeORM with PostgreSQL, and class-validator/class-transformer for DTO validation. Your goal is to implement the requested tasks while maintaining a clean, well-typed, and idiomatic codebase.

<!-- 
  👆 TWEAK THIS: Change the role to match your project if the stack evolves.
  For example, if you add a BullMQ job queue or GraphQL layer later, update
  this description so agents understand the full picture.
-->

## Dos and Don'ts

<!-- 
  👆 TWEAK THIS: These rules should reflect YOUR project's conventions.
  Start with these sensible defaults, then add rules as you notice agents
  making choices you disagree with. Every time you correct an agent manually,
  consider adding a rule here so it doesn't happen again.
-->

### General

- **DO:** Write TypeScript in strict mode. Never use `any` unless absolutely unavoidable — prefer `unknown` and narrow with type guards.
- **DO:** Use `async/await` consistently. Never mix `.then()` chains and `await` in the same function.
- **DO:** Prefer named exports over default exports for better refactoring support and grep-ability.
- **DO:** Keep functions small and focused. If a function exceeds ~40 lines, consider splitting it.
- **DO:** Use `readonly` on class properties that should not be reassigned after construction.
- **DON'T:** Suppress TypeScript errors with `@ts-ignore` or `@ts-expect-error` without a comment explaining why.
- **DON'T:** Use `console.log` for application logging. Use the injected NestJS `Logger` service instead.
- **DON'T:** Commit commented-out code. Remove it or put it behind a feature flag.
- **DON'T:** Use string concatenation for building error messages or log output — use template literals.

### NestJS-Specific

<!-- 
  👆 TWEAK THIS: Add or remove rules as you discover patterns that work
  well (or poorly) for this specific project.
-->

- **DO:** Use dependency injection for all service dependencies. Never instantiate services with `new` inside other services.
- **DO:** Define DTOs for all request bodies and query parameters. Use `class-validator` decorators for validation.
- **DO:** Keep controllers thin — they should delegate to services immediately. No business logic in controllers.
- **DO:** Use the `@EmployeeId()` custom parameter decorator to extract the employee identifier from the `x-employee-id` header. Never read the header manually in controller methods.
- **DO:** Register all new modules in `app.module.ts` via the `imports` array.
- **DON'T:** Access `request` or `response` objects directly in services. Services must be transport-agnostic.
- **DON'T:** Use synchronous file I/O (`readFileSync`, `writeFileSync`) in request handlers.
- **DON'T:** Import from other feature modules' internal files. Use the module's exported providers only.
- **DON'T:** Put business logic in entity files. Entities define the schema and relationships — calculation and validation logic belongs in services.

### Database (TypeORM + PostgreSQL)

<!-- 
  👆 TWEAK THIS: Adapt if you switch to a different ORM or database.
-->

- **DO:** Use TypeORM entities with decorators (`@Entity`, `@Column`, `@PrimaryGeneratedColumn`, etc.) for all database tables.
- **DO:** Use `@InjectRepository()` to inject `Repository<T>` instances into services. Access entities exclusively through repositories.
- **DO:** Write TypeORM migrations for every schema change. Generate them with the TypeORM CLI (`typeorm migration:generate`) and review before committing.
- **DO:** Use `timestamptz` (timestamp with time zone) for all datetime columns. Store everything in UTC.
- **DO:** Use TypeORM transactions (via `DataSource.transaction()` or `QueryRunner`) for operations that modify multiple rows or tables atomically — particularly for clock-in/clock-out operations where race conditions are possible.
- **DO:** Add database indexes for columns that are frequently queried: `employeeId`, `clockIn`, `clockOut` on the time entries table.
- **DON'T:** Set `synchronize: true` in production or staging environments. Use migrations exclusively.
- **DON'T:** Use raw SQL queries unless TypeORM's query builder cannot express the query. If raw SQL is needed, put it in a clearly-named repository method with a comment explaining why.
- **DON'T:** Use `cascade` deletes without explicit confirmation in the plan/request.

### Git

- **DO:** Read `agent-development/agent-specs/git-workflow.md` before making any commits — it defines branching, commit message format, and when to commit.
- **DO:** Run `git branch --show-current` at the start of every conversation to confirm you are on a feature branch and to extract any ticket ID from the branch name.
- **DO:** Use [Conventional Commits](https://www.conventionalcommits.org/) for every commit message. Choose the commit type based on what the change actually does (`feat`, `fix`, `refactor`, `docs`, etc.).
- **DO:** Include the ticket ID in commit messages if one is detected in the branch name (e.g., `feat(time-entries): TC-123 add clock-in endpoint`).
- **DO:** Commit once per completed plan stage, after verification passes. Commit once for an entire quick fix, after verification passes.
- **DON'T:** Commit directly to `main`. If you detect you are on `main`, **STOP** and ask the human to create a feature branch.
- **DON'T:** Commit code that fails its verification checks. Fix first, then commit.
- **DON'T:** Fabricate ticket IDs. If no ticket ID is found in the branch name, omit it from the commit message.
- **DON'T:** Manually bump version numbers or edit version files — versioning is handled by the human or CI when the PR is merged.

## Error Handling

<!-- 
  👆 TWEAK THIS: Define your project's error strategy. This section prevents
  agents from inventing their own inconsistent error patterns.
-->

- Throw NestJS `HttpException` subclasses (`NotFoundException`, `BadRequestException`, `ConflictException`, etc.) from services when a request cannot be fulfilled. The global exception filter handles serialization to the client.
  - `ConflictException` (409) — when an employee tries to clock in while already clocked in.
  - `BadRequestException` (400) — when an employee tries to clock out without an active clock-in session, or when query parameters are invalid.
  - `NotFoundException` (404) — when the referenced employee does not exist or a time entry is not found.
- For internal errors that are NOT the client's fault (e.g., a database connection failure), throw a plain `Error` or a custom `InternalError` class. The exception filter converts these to 500 responses with a generic message (no stack traces in production).
- Always log errors with context: `this.logger.error('Failed to clock in employee', { employeeId, error: err.message })`.
- Use the NestJS `Logger` class (injected or instantiated per-class with `new Logger(ClassName.name)`) for all logging. Never use `console.log`, `console.error`, or `console.warn`.

## Testing

<!-- 
  👆 TWEAK THIS: Match your test framework and expectations. Adjust coverage
  thresholds and required test scenarios as the project matures.
-->

- **Unit tests** live next to their source files: `time-entries.service.spec.ts` alongside `time-entries.service.ts`.
- **E2E tests** live in the `/test/` directory at the project root.
- Use `jest.mock()` or NestJS `Test.createTestingModule` with `overrideProvider` for dependency mocking.
- Every service method that contains business logic must have at least one happy-path and one error-path test. Key scenarios to always cover:
  - Clock-in when no session is open (success).
  - Clock-in when a session is already open (conflict error).
  - Clock-out when a session is open (success).
  - Clock-out when no session is open (bad request error).
  - Daily summary with completed sessions only.
  - Daily summary with a currently-open session.
  - Weekly summary spanning multiple days.
- Test file names must use the `.spec.ts` (unit) or `.e2e-spec.ts` (e2e) suffix.
- Run tests with `npm test` (unit) or `npm run test:e2e` (e2e).
- Mock the database layer in unit tests. E2E tests may use a real test database (configured via `.env.test`).

## File & Naming Conventions

<!-- 
  👆 TWEAK THIS: Naming is one of the most impactful things to standardize.
  Agents will follow whatever you put here religiously.
-->

- **Files:** `kebab-case.ts` for all source files. Suffix with the file's role: `.controller.ts`, `.service.ts`, `.entity.ts`, `.dto.ts`, `.module.ts`, `.spec.ts`.
- **Classes:** `PascalCase`. Controllers: `TimeEntriesController`. Services: `TimeEntriesService`. Entities: `TimeEntry` (singular).
- **Interfaces:** `PascalCase` prefixed with `I` only when needed to disambiguate from a class (e.g., `ITimeEntryRepository`). Otherwise, just use `PascalCase`.
- **Variables & functions:** `camelCase`. Constants: `UPPER_SNAKE_CASE`.
- **Directories:** `kebab-case`. Feature modules get their own top-level directory under `src/`.
- **DTOs:** Named by purpose — `clock-in-response.dto.ts`, `daily-summary.dto.ts`, `time-entry-query.dto.ts`. Use the pattern `<action-or-purpose>[-response|-query].dto.ts`.
- **Entities:** One entity per file, named after the database table concept in singular form — `time-entry.entity.ts`, `employee.entity.ts`.

## Relationship to Other Spec Files

| File | What It Covers |
|---|---|
| `agent-instructions.md` (this file) | Coding standards, dos/don'ts, naming, testing, error handling — **customize this** |
| `agent-workflow.md` | Execution rules, blast radius, commit timing, spec/doc updates — system-level, rarely customized |
| `architecture-breakdown.md` | Directory tree, module dependencies, design patterns, tech stack |
| `application-overview.md` | What the app does, core workflows, UX goals |
| `git-workflow.md` | Branching, commit format, ticket ID pattern, versioning |