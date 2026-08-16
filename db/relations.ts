import {
  defineRelations,
} from "drizzle-orm";

import * as schema from "./schema";

export const relations = defineRelations(
  schema,
  (r) => ({
    /* ---------------------------------------------------------------------- */
    /* Better Auth                                                            */
    /* ---------------------------------------------------------------------- */

    user: {
      sessions: r.many.session(),
      accounts: r.many.account(),
      patient: r.one.patients(),
    },

    session: {
      user: r.one.user({
        from: r.session.userId,
        to: r.user.id,
      }),
    },

    account: {
      user: r.one.user({
        from: r.account.userId,
        to: r.user.id,
      }),
    },

    /* ---------------------------------------------------------------------- */
    /* Clinic                                                                 */
    /* ---------------------------------------------------------------------- */

    clinic: {
      schedules: r.many.schedules(),
    },

    doctor: {
      schedules: r.many.schedules(),
    },

    schedule: {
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

    slot: {
      schedule: r.one.schedules({
        from: r.slots.scheduleId,
        to: r.schedules.id,
      }),

      booking: r.one.bookings({
        from: r.slots.id,
        to: r.bookings.slotId,
      }),
    },

    /* ---------------------------------------------------------------------- */
    /* Patient                                                                */
    /* ---------------------------------------------------------------------- */

    patient: {
      user: r.one.user({
        from: r.patients.userId,
        to: r.user.id,
      }),

      bookings: r.many.bookings(),
    },

    /* ---------------------------------------------------------------------- */
    /* Booking                                                                */
    /* ---------------------------------------------------------------------- */

    booking: {
      patient: r.one.patients({
        from: r.bookings.patientId,
        to: r.patients.id,
      }),

      slot: r.one.slots({
        from: r.bookings.slotId,
        to: r.slots.id,
      }),
    },
  }),
);