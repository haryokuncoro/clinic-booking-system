# Clinic Book Appointment

A clinic appointment booking application built with Next.js. Patients can book an appointment through a public step-by-step flow, while administrators manage the clinic's operational data from a protected dashboard.

## Features

### Public booking

- Select a clinic, doctor, date, and available time slot.
- Enter patient details and submit a booking without creating an account.
- Find or create the patient record by phone number.
- Receive a generated booking code on the confirmation step.

### Admin dashboard

The `/dashboard` area is restricted to users with the `admin` role and includes:

- Dashboard metrics and booking trends.
- Clinic management.
- Doctor management, including clinic and specialty assignment.
- Patient search and management.
- Schedule management with day, time, capacity, and validity dates.
- Slot generation and availability management.
- Booking review, cancellation, and rescheduling.
- Profile and password settings.

## Technology

- [Next.js](https://nextjs.org/) 15 with the App Router and React 19
- [TypeScript](https://www.typescriptlang.org/)
- [Drizzle ORM](https://orm.drizzle.team/) with PostgreSQL
- [Better Auth](https://www.better-auth.com/) for email/password authentication and sessions
- Tailwind CSS 4 and shadcn/ui components

## Requirements

- Node.js 20 or newer
- PostgreSQL
- npm, or Bun if you prefer the seed script's native runtime

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   NEXT_PUBLIC_BASE_URL=http://localhost:3000
   ```

3. Apply the database migrations:

   ```bash
   npm run migrate
   ```

4. Optionally load the development dataset:

   ```bash
   npm run seed
   ```

   The seed script clears the application tables before inserting data. It creates an admin account with the credentials below, along with sample clinics, doctors, patients, schedules, slots, and bookings.

   ```text
   Email:    admin@mail.com
   Password: Password123
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) for the public application. Use `/book` to start a booking and `/dashboard/login` to access the administrator login.

## Available scripts

| Command            | Description                                              |
| ------------------ | -------------------------------------------------------- |
| `npm run dev`      | Start the development server with Turbopack              |
| `npm run build`    | Create a production build                                |
| `npm run start`    | Start the production server                              |
| `npm run lint`     | Run ESLint                                               |
| `npm run migrate`  | Apply pending Drizzle migrations                         |
| `npm run generate` | Generate a Drizzle migration; provide a migration name   |
| `npm run seed`     | Replace the database contents with development seed data |

## Current status

This project is set up for local development and demonstration. Before production use, review authentication and authorization across server actions, replace the seeded credentials, add production-safe environment management, and decide whether public phone-based booking meets the application's privacy and abuse-prevention requirements. The seed script is destructive and should not be run against a production database.
