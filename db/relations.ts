import {
  defineRelations,
  defineRelationsPart,
} from "drizzle-orm";

import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  clinics: {
    schedules: r.many.schedules(),
  },

  doctors: {
    schedules: r.many.schedules(),
  },

  schedules: {
    clinic: r.one.clinics({
      from: r.schedules.clinicId,
      to: r.clinics.id,
    }),

    doctor: r.one.doctors({
      from: r.schedules.doctorId,
      to: r.doctors.id,
    }),

    slots: r.many.slots(),
  },

  slots: {
    schedule: r.one.schedules({
      from: r.slots.scheduleId,
      to: r.schedules.id,
    }),

    booking: r.one.bookings({
      from: r.slots.id,
      to: r.bookings.slotId,
    }),
  },

  patients: {
    bookings: r.many.bookings(),
  },

  bookings: {
    patient: r.one.patients({
      from: r.bookings.patientId,
      to: r.patients.id,
    }),

    slot: r.one.slots({
      from: r.bookings.slotId,
      to: r.slots.id,
    }),
  },
}));

export const part = defineRelationsPart(schema, (r) => ({
  schedules: {
    clinic: r.one.clinics({
      from: r.schedules.clinicId,
      to: r.clinics.id,
    }),

    doctor: r.one.doctors({
      from: r.schedules.doctorId,
      to: r.doctors.id,
    }),
  },

  slots: {
    schedule: r.one.schedules({
      from: r.slots.scheduleId,
      to: r.schedules.id,
    }),
  },

  bookings: {
    patient: r.one.patients({
      from: r.bookings.patientId,
      to: r.patients.id,
    }),

    slot: r.one.slots({
      from: r.bookings.slotId,
      to: r.slots.id,
    }),
  },
}));