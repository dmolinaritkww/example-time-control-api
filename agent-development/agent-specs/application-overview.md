# Application Overview

<!-- 
  ╔══════════════════════════════════════════════════════════════════════════════╗
  ║  GENERATED DURING PROJECT BOOTSTRAP — Keep this file up to date as the     ║
  ║  project evolves. Update it whenever scope, workflows, or goals change.    ║
  ╚══════════════════════════════════════════════════════════════════════════════╝
  
  This file should give any agent (or human) a quick understanding of what your
  application does, who it's for, and what the key workflows look like.
  
  Keep it concise — think "elevator pitch + main user journeys." The architecture
  details go in architecture-breakdown.md instead.
-->

## Purpose

A NestJS-based REST API for employee time control (clock-in / clock-out) within a company. Employees use this API to register when they start and stop working. The API tracks these time entries and provides calculated summaries of working hours per day and per week. It is designed to be consumed by a separate, unrelated front-end application.

The primary goal is simplicity and reliability: employees must be able to clock in and clock out with minimal friction, and managers/employees must be able to retrieve accurate working-hour summaries at any time.

## Core Workflows

1. **Clock In:** An employee registers the start of a work period. The API records the current timestamp as a clock-in event. Only one open (un-closed) clock-in session is allowed per employee at a time — attempting to clock in while already clocked in returns an error.

2. **Clock Out:** An employee registers the end of a work period. The API records the current timestamp as a clock-out event, closing the currently open session. Attempting to clock out without an active clock-in session returns an error.

3. **Daily Hours Summary:** The API provides an endpoint that returns the total working hours for a given employee on a specific date. This includes all completed clock-in/clock-out pairs for that day, plus any currently-open session (calculated up to the current time).

4. **Weekly Hours Summary:** The API provides an endpoint that returns the total working hours for a given employee across a specific week (Monday–Sunday). This aggregates the daily totals and provides a per-day breakdown alongside the weekly total.

5. **Time Entry History:** Employees can retrieve a paginated list of their raw clock-in/clock-out records, filtered by date range. This allows the front-end to display a detailed activity log.

## Key UX Goals

- **Simplicity:** Clock-in and clock-out should each be a single API call with no required request body beyond employee identification. The API should be intuitive enough that the front-end team can integrate with minimal documentation.
- **Accuracy:** Working hours must be calculated precisely, accounting for sessions that span midnight (split across two days), currently-open sessions, and edge cases like multiple short sessions in a single day.
- **Fast responses:** All endpoints should respond within 200ms under normal load. Summary calculations should be efficient even for employees with many time entries.
- **Clear error messages:** Invalid operations (double clock-in, clock-out without clock-in, querying future dates) should return descriptive error messages that the front-end can display directly to the user.
- **Timezone awareness:** All timestamps are stored in UTC. The API accepts and returns ISO 8601 formatted timestamps. The front-end is responsible for converting to the user's local timezone for display.

## Out of Scope

- **User authentication and authorization:** Handled by an external system. The API receives a verified employee identifier (e.g., `x-employee-id` header) from an API gateway or middleware. This API trusts that header and does not perform its own authentication.
- **Front-end application:** The front-end is a separate, unrelated project. This API only provides the REST endpoints.
- **Payroll integration:** The API calculates working hours but does not handle salary computation, overtime rules, or payroll exports. These may be added in a future phase.
- **Leave / vacation management:** Tracking PTO, sick days, or holidays is not part of this API's scope.
- **Shift scheduling:** The API records actual clock-in/clock-out events but does not manage planned schedules or rosters.
- **Notifications or alerts:** No push notifications, emails, or alerts for late clock-ins, overtime thresholds, etc.