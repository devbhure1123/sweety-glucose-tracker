# Sweety – Blood Glucose Tracker

A full-stack glucose tracking application built with React, Express, Prisma and PostgreSQL.

## Features
- Secure signup and login with bcrypt password hashing and JWT authentication.
- User-specific glucose readings with CRUD operations.
- Four daily slots: Morning (Fasting), After Breakfast, After Lunch, After Dinner.
- Validation: 40–600 mg/dL, integer values, no future dates, maximum four readings per day, unique slot per date.
- Dashboard, daily/month-to-date/previous-month reports, charts and printable reports.
- Search, filters and pagination.
- Password reset and email verification OTP flows.

## Tech Stack
React, Vite, Node.js, Express, PostgreSQL, Prisma, Zod, JWT, bcrypt.

## Local Setup
1. Install Node.js 22+, pnpm and PostgreSQL.
2. Copy `.env.example` to `.env` and configure credentials.
3. Install dependencies:
   `pnpm --dir server install`
   `pnpm --dir client install`
4. Generate Prisma client and migrate:
   `pnpm --dir server exec prisma generate`
   `pnpm --dir server exec prisma migrate deploy`
5. Seed demo data:
   `pnpm --dir server seed`
6. Start API:
   `pnpm --dir server dev`
7. Start frontend in another terminal:
   `pnpm --dir client dev`

## Docker
Configure root `.env` and run:
`docker compose up --build`

## Demo Account
Email: demo@sweety.app
Password: SweetyDemo@123

Run the seed command to create the demo account and sample readings.

## Tests
Run backend validation tests:
`pnpm --dir server test`

Build frontend:
`pnpm --dir client build`

## Environment Variables
See root `.env.example` and `client/.env.example`.

## Notes & Assumptions
- Glucose readings are stored in mg/dL.
- A user can record one reading per slot per day, up to four daily.
- Reports are calculated from the authenticated user's readings.
- Pagination defaults to 20 records per API request.
- Email verification and password reset require valid Brevo API credentials.

## Future Improvements
- Expand integration test coverage for edge cases and automated CI runs.
- More detailed accessibility and responsive UI testing.
- Optional doctor role and scheduled background notifications.
