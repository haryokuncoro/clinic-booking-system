import {
  date,
  integer,
  pgEnum,
  pgTable,
  time,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const slotStatusEnum = pgEnum("slot_status", [
  "AVAILABLE",
  "BOOKED",
  "BLOCKED",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "CONFIRMED",
  "CANCELLED",
  "CHECKED_IN",
  "COMPLETED",
  "NO_SHOW",
]);

/* -------------------------------------------------------------------------- */
/* Clinics                                                                    */
/* -------------------------------------------------------------------------- */

export const clinics = pgTable("clinics", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),

  address: varchar("address", { length: 500 }).notNull(),

  phone: varchar("phone", { length: 50 }),

  openingTime: time("opening_time").notNull(),

  closingTime: time("closing_time").notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Doctors                                                                    */
/* -------------------------------------------------------------------------- */

export const doctors = pgTable("doctors", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),

  specialty: varchar("specialty", { length: 255 }).notNull(),

  experienceYears: integer("experience_years").notNull(),

  rating: integer("rating"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Schedules                                                                  */
/* -------------------------------------------------------------------------- */

export const schedules = pgTable("schedules", {
  id: uuid("id").defaultRandom().primaryKey(),

  clinicId: uuid("clinic_id")
    .notNull()
    .references(() => clinics.id, {
      onDelete: "cascade",
    }),

  doctorId: uuid("doctor_id")
    .notNull()
    .references(() => doctors.id, {
      onDelete: "cascade",
    }),

  date: date("date").notNull(),

  startTime: time("start_time").notNull(),

  endTime: time("end_time").notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Slots                                                                      */
/* -------------------------------------------------------------------------- */

export const slots = pgTable("slots", {
  id: uuid("id").defaultRandom().primaryKey(),

  scheduleId: uuid("schedule_id")
    .notNull()
    .references(() => schedules.id, {
      onDelete: "cascade",
    }),

  startTime: time("start_time").notNull(),

  endTime: time("end_time").notNull(),

  status: slotStatusEnum("status")
    .default("AVAILABLE")
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Patients                                                                   */
/* -------------------------------------------------------------------------- */

export const patients = pgTable("patients", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),

  phone: varchar("phone", { length: 50 }).notNull(),

  dateOfBirth: date("date_of_birth"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Bookings                                                                   */
/* -------------------------------------------------------------------------- */

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),

  bookingCode: varchar("booking_code", {
    length: 50,
  })
    .notNull()
    .unique(),

  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id),

  slotId: uuid("slot_id")
    .notNull()
    .unique()
    .references(() => slots.id),

  status: bookingStatusEnum("status")
    .default("CONFIRMED")
    .notNull(),

  consultationFee: integer("consultation_fee").notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});