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
      .defaultNow()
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
      .defaultNow()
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

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export type SelectClinic = typeof clinics.$inferSelect;
export type InsertClinic = typeof clinics.$inferInsert;


/* -------------------------------------------------------------------------- */
/* Doctor                                                                     */
/* -------------------------------------------------------------------------- */

// Fixed set of specialties as an enum — add new values here as needed.
export const specialtyEnum = pgEnum("specialty", [
  "GENERAL_PRACTICE",
  "CARDIOLOGY",
  "DERMATOLOGY",
  "PEDIATRICS",
  "ORTHOPEDICS",
  "NEUROLOGY",
  "GYNECOLOGY",
  "ENT",
  "OPHTHALMOLOGY",
  "PSYCHIATRY",
  "DENTISTRY",
  "OTHER",
]);

export const doctors = pgTable(
  "doctor",
  {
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
    }),

    specialty: specialtyEnum("specialty").notNull(),

    isActive: boolean("is_active")
      .default(true)
      .notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("doctor_specialty_idx").on(
      table.specialty,
    ),
  ],
);

export type SelectDoctor = typeof doctors.$inferSelect;
export type InsertDoctor = typeof doctors.$inferInsert;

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

    // 0 = Sunday ... 6 = Saturday
    dayOfWeek: integer("day_of_week").notNull(),

    startTime: time("start_time").notNull(),

    endTime: time("end_time").notNull(),

    validFrom: date("valid_from").notNull(),

    validUntil: date("valid_until").notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("schedule_doctorId_idx").on(table.doctorId),

    index("schedule_clinicId_idx").on(table.clinicId),

    index("schedule_dayOfWeek_idx").on(table.dayOfWeek),

    index("schedule_validity_idx").on(
      table.validFrom,
      table.validUntil,
    ),
  ],
);

export type SelectSchedule = typeof schedules.$inferSelect;
export type InsertSchedule = typeof schedules.$inferInsert;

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

    // Concrete calendar date.
    // The schedule defines "Monday",
    // while the slot defines "Monday, August 17 2026".
    date: date("date").notNull(),

    startTime: time("start_time").notNull(),

    endTime: time("end_time").notNull(),

    status: slotStatusEnum("status")
      .default("AVAILABLE")
      .notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("slot_schedule_date_start_unique").on(
      table.scheduleId,
      table.date,
      table.startTime,
    ),

    index("slot_schedule_date_status_idx").on(
      table.scheduleId,
      table.date,
      table.status,
    ),

    index("slot_date_idx").on(table.date),
  ],
);

export type SelectSlot = typeof slots.$inferSelect;
export type InsertSlot = typeof slots.$inferInsert;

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

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export type SelectPatient = typeof patients.$inferSelect;
export type InsertPatient = typeof patients.$inferInsert;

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

    // Booking/clinical history must survive a patient record being
    // deactivated, so this intentionally does NOT cascade delete.
    // Deactivate patients via patients.isActive instead.
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, {
        onDelete: "restrict",
      }),

    slotId: uuid("slot_id")
      .notNull()
      .unique()
      .references(() => slots.id, {
        onDelete: "restrict",
      }),

    status: bookingStatusEnum("status")
      .default("CONFIRMED")
      .notNull(),

    // Why the patient is coming in — free text from the booking form.
    reasonForVisit: text("reason_for_visit"),

    consultationFee: integer(
      "consultation_fee",
    ).notNull(),

    checkedInAt: timestamp("checked_in_at"),

    cancelledAt: timestamp("cancelled_at"),

    cancelledBy: text("cancelled_by").references(
      () => user.id,
    ),

    cancellationReason: text("cancellation_reason"),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    // Patient's booking history
    index("booking_patientId_idx").on(
      table.patientId,
    ),
    // Dashboard/queue views filtered by status
    index("booking_status_idx").on(table.status),
  ],
);

export type SelectBooking = typeof bookings.$inferSelect;
export type InsertBooking = typeof bookings.$inferInsert;

