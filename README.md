# time-control-api

A NestJS REST API for employee time control (clock-in / clock-out). Employees use this API to register when they start and stop working. The API tracks time entries and provides calculated summaries of working hours per day and per week.

This API is designed to be consumed by a separate front-end application. It trusts an `x-employee-id` header injected by an upstream API gateway and does not handle authentication itself.

---

## Prerequisites

| Requirement | Version |
|---|---|
| Node.js | 20 LTS (`node --version` should print `v20.x.x`) |
| npm | 10+ (bundled with Node 20) |
| PostgreSQL | 16 |

> **Note:** PostgreSQL must be running and accessible before starting the application. The API does not create the database automatically — you must create it manually (see Setup step 3).

---

## Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd <repository-directory>
```

### 2. Copy the environment file and fill in your values

```bash
cp .env.example .env
```

Open `.env` in your editor and update the database credentials to match your local PostgreSQL instance. See [Environment Variables](#environment-variables) below for a description of each variable.

### 3. Create the PostgreSQL database

Connect to your PostgreSQL instance and create the database:

```sql
CREATE DATABASE time_control;
```

Replace `time_control` with the value you set for `DB_DATABASE` in your `.env` if you changed it.

### 4. Install dependencies

```bash
npm install
```

### 5. Run database migrations

Apply all pending schema migrations to bring your database up to date:

```bash
npm run typeorm migration:run -- -d src/database/data-source.ts
```

> **Note:** A `data-source.ts` file for the TypeORM CLI will be added in a future task. If it does not yet exist, skip this step — no migrations exist yet.

### 6. Start the development server

```bash
npm run start:dev
```

The server starts with hot-reload enabled. You should see a log message like:

```
[Bootstrap] Application is running on port 3000
```

All API endpoints are served under the `/api` prefix (e.g., `POST /api/clock-in`).

---

## Environment Variables

All environment variables are documented in `.env.example`. Copy that file to `.env` and fill in your values.

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | Port the HTTP server listens on |
| `NODE_ENV` | No | `development` | Controls SQL logging and dev-only behaviour (`development` \| `production` \| `test`) |
| `DB_HOST` | **Yes** | — | Hostname or IP of the PostgreSQL server |
| `DB_PORT` | No | `5432` | Port PostgreSQL is listening on |
| `DB_USERNAME` | **Yes** | — | PostgreSQL username |
| `DB_PASSWORD` | **Yes** | — | PostgreSQL password |
| `DB_DATABASE` | **Yes** | — | Name of the PostgreSQL database |

The application will **refuse to start** if any required variable is missing or invalid — you will see a descriptive validation error in the console.

---

## Available npm Scripts

| Script | Command | Description |
|---|---|---|
| `start` | `npm start` | Start the application in production mode (requires `npm run build` first) |
| `start:dev` | `npm run start:dev` | Start with hot-reload (development) |
| `start:debug` | `npm run start:debug` | Start with hot-reload and Node.js debugger attached |
| `start:prod` | `npm run start:prod` | Run the compiled output from `dist/` |
| `build` | `npm run build` | Compile TypeScript to `dist/` |
| `test` | `npm test` | Run unit tests |
| `test:watch` | `npm run test:watch` | Run unit tests in watch mode |
| `test:cov` | `npm run test:cov` | Run unit tests with coverage report |
| `test:e2e` | `npm run test:e2e` | Run end-to-end tests |
| `lint` | `npm run lint` | Lint and auto-fix source files with ESLint |
| `format` | `npm run format` | Format source files with Prettier |
| `typeorm` | `npm run typeorm` | TypeORM CLI entry point (see Migrations) |

---

## Database Migrations

This project uses TypeORM migrations for all schema changes. The `synchronize` option is always `false` — the database schema is never modified automatically.

### Run pending migrations

```bash
npm run typeorm migration:run -- -d src/database/data-source.ts
```

### Revert the last migration

```bash
npm run typeorm migration:revert -- -d src/database/data-source.ts
```

### Generate a new migration (after modifying an entity)

```bash
npm run typeorm migration:generate -- -d src/database/data-source.ts src/database/migrations/MigrationName
```

Review the generated migration file before committing it — always verify that the SQL it will execute matches your intent.

---

## Project Structure

```
src/
├── main.ts                    ← Entry point (global prefix, ValidationPipe, HttpExceptionFilter)
├── app.module.ts              ← Root module
├── config/                    ← Environment configuration (Joi validation)
├── database/                  ← TypeORM setup and migrations
└── common/                    ← Shared filters, decorators, interfaces
```

Feature modules (`employees`, `time-entries`, `working-hours`) will be added in subsequent development tasks.

---

## API Overview

> Feature endpoints are not yet implemented. This section will be expanded as modules are added.

All endpoints are served under the `/api` prefix. The API expects an `x-employee-id` header on all feature requests, identifying the employee making the request. This header is injected by an upstream API gateway.

### Error Response Format

All errors return a consistent JSON shape:

```json
{
  "statusCode": 404,
  "message": "Employee not found",
  "error": "NOT_FOUND",
  "timestamp": "2026-03-03T14:00:00.000Z",
  "path": "/api/clock-in"
}
```

---

## License

ISC
