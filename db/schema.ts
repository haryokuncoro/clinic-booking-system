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

// Per-day opening hours instead of a single global open/close time,
// so clinics can vary hours by day.
export const clinicHours = pgTable(
  "clinic_hours",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, {
        onDelete: "cascade",
      }),

    // 0 = Sunday ... 6 = Saturday
    dayOfWeek: integer("day_of_week").notNull(),

    openingTime: time("opening_time").notNull(),

    closingTime: time("closing_time").notNull(),

    createdAt: timestamp("created_at")
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("clinic_hours_clinic_day_unique").on(
      table.clinicId,
      table.dayOfWeek,
    ),
    index("clinic_hours_clinicId_idx").on(
      table.clinicId,
    ),
  ],
);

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

    specialty: specialtyEnum("specialty").notNull(),

    experienceYears: integer(
      "experience_years",
    ).notNull(),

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

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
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
    // Doctor's calendar view: "give me this doctor's schedule for date X"
    index("schedule_doctorId_date_idx").on(
      table.doctorId,
      table.date,
    ),
  ],
);

/* -------------------------------------------------------------------------- */
/* Slot                                                                       */
/* -------------------------------------------------------------------------- */

// NOTE ON SLOT/BOOKING SYNC:
// `status` here is the fast-read source of truth for "can this slot be
// booked right now", but it must only ever be changed inside the same
// transaction that inserts/cancels the corresponding `booking` row:
//   1. SELECT ... FOR UPDATE the slot
//   2. verify status = 'AVAILABLE'
//   3. INSERT booking + UPDATE slot.status = 'BOOKED'
//   commit together (and the reverse on cancellation, resetting to
//   'AVAILABLE'). Never update slot.status from application code without
//   also writing/removing the booking row in the same transaction.
// 'BLOCKED' is reserved for manual admin holds with no booking attached.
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

    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique(
      "slot_schedule_start_unique",
    ).on(
      table.scheduleId,
      table.startTime,
    ),
    // "find available slots for this schedule" is the hottest read path
    index("slot_scheduleId_status_idx").on(
      table.scheduleId,
      table.status,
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

// Full audit trail of every status transition, independent of the
// convenience timestamps (checkedInAt/cancelledAt) on `booking` itself.
export const bookingStatusHistory = pgTable(
  "booking_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, {
        onDelete: "cascade",
      }),

    fromStatus: bookingStatusEnum("from_status"),

    toStatus: bookingStatusEnum(
      "to_status",
    ).notNull(),

    changedBy: text("changed_by").references(
      () => user.id,
    ),

    changedAt: timestamp("changed_at")
      .defaultNow()
      .notNull(),

    // History rows are append-only and never modified after insert, but
    // kept for schema consistency across all tables.
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("bookingStatusHistory_bookingId_idx").on(
      table.bookingId,
    ),
  ],
);