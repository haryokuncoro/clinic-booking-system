import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uuid,
  varchar,
  index,
  unique,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Better Auth                                                                */
/* -------------------------------------------------------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),

  name: text("name").notNull(),

  email: text("email").notNull().unique(),

  emailVerified: boolean("email_verified")
    .default(false)
    .notNull(),

  image: text("image"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),

    expiresAt: timestamp("expires_at").notNull(),

    token: text("token").notNull().unique(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),

    ipAddress: text("ip_address"),

    userAgent: text("userAgent"),

    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
  },
  (table) => [
    index("session_userId_idx").on(table.userId),
  ],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),

    accountId: text("account_id").notNull(),

    providerId: text("provider_id").notNull(),

    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),

    accessToken: text("access_token"),

    refreshToken: text("refresh_token"),

    idToken: text("id_token"),

    accessTokenExpiresAt: timestamp(
      "access_token_expires_at",
    ),

    refreshTokenExpiresAt: timestamp(
      "refresh_token_expires_at",
    ),

    scope: text("scope"),

    password: text("password"),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("account_userId_idx").on(table.userId),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),

    identifier: text("identifier").notNull(),

    value: text("value").notNull(),

    expiresAt: timestamp("expires_at").notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("verification_identifier_idx").on(
      table.identifier,
    ),
  ],
);

/* -------------------------------------------------------------------------- */
/* Clinic                                                                     */
/* -------------------------------------------------------------------------- */

export const clinics = pgTable("clinic", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", {
    length: 255,
  }).notNull(),

  address: varchar("address", {
    length: 500,
  }).notNull(),

  phone: varchar("phone", {
    length: 50,
  }),

  openingTime: time("opening_time").notNull(),

  closingTime: time("closing_time").notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Doctor                                                                     */
/* -------------------------------------------------------------------------- */

export const doctors = pgTable("doctor", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", {
    length: 255,
  }).notNull(),

  specialty: varchar("specialty", {
    length: 255,
  }).notNull(),

  experienceYears: integer(
    "experience_years",
  ).notNull(),

  rating: integer("rating"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Schedule                                                                   */
/* -------------------------------------------------------------------------- */

export const schedules = pgTable(
  "schedule",
  {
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

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique(
      "schedule_clinic_doctor_date_start_unique",
    ).on(
      table.clinicId,
      table.doctorId,
      table.date,
      table.startTime,
    ),
  ],
);

/* -------------------------------------------------------------------------- */
/* Slot                                                                       */
/* -------------------------------------------------------------------------- */

export const slotStatusEnum = pgEnum("slot_status", [
  "AVAILABLE",
  "BOOKED",
  "BLOCKED",
]);

export const slots = pgTable(
  "slot",
  {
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

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique(
      "slot_schedule_start_unique",
    ).on(
      table.scheduleId,
      table.startTime,
    ),
  ],
);

/* -------------------------------------------------------------------------- */
/* Patient                                                                    */
/* -------------------------------------------------------------------------- */

export const patients = pgTable("patient", {
  id: uuid("id").defaultRandom().primaryKey(),

  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, {
      onDelete: "cascade",
    }),

  name: varchar("name", {
    length: 255,
  }).notNull(),

  phone: varchar("phone", {
    length: 50,
  }).notNull(),

  dateOfBirth: date("date_of_birth"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/* -------------------------------------------------------------------------- */
/* Booking                                                                    */
/* -------------------------------------------------------------------------- */

export const bookingStatusEnum = pgEnum(
  "booking_status",
  [
    "CONFIRMED",
    "CANCELLED",
    "CHECKED_IN",
    "COMPLETED",
    "NO_SHOW",
  ],
);

export const bookings = pgTable(
  "booking",
  {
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

    consultationFee: integer(
      "consultation_fee",
    ).notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
);