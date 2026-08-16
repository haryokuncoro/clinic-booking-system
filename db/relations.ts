import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  /* ---------------------------------------------------------------------- */
  /* Better Auth                                                            */
  /* ---------------------------------------------------------------------- */

  user: {
    sessions: r.many.session(),
    accounts: r.many.account(),

    patient: r.one.patients({
      from: r.user.id,
      to: r.patients.userId,
    }),

    doctor: r.one.doctors({
      from: r.user.id,
      to: r.doctors.userId,
    }),

    // Bookings this user cancelled (staff/patient acting via cancelledBy)
    cancelledBookings: r.many.bookings({
      from: r.user.id,
      to: r.bookings.cancelledBy,
    }),

    // Status-history rows this user triggered
    bookingStatusChanges: r.many.bookingStatusHistory({
      from: r.user.id,
      to: r.bookingStatusHistory.changedBy,
    }),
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

  clinics: {
    schedules: r.many.schedules(),
    clinicHours: r.many.clinicHours(),
  },

  clinicHours: {
    clinic: r.one.clinics({
      from: r.clinicHours.clinicId,
      to: r.clinics.id,
    }),
  },

  /* ---------------------------------------------------------------------- */
  /* Doctor                                                                 */
  /* ---------------------------------------------------------------------- */

  doctors: {
    user: r.one.user({
      from: r.doctors.userId,
      to: r.user.id,
    }),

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

  /* ---------------------------------------------------------------------- */
  /* Patient                                                                */
  /* ---------------------------------------------------------------------- */

  patients: {
    user: r.one.user({
      from: r.patients.userId,
      to: r.user.id,
    }),

    bookings: r.many.bookings(),
  },

  /* ---------------------------------------------------------------------- */
  /* Booking                                                                */
  /* ---------------------------------------------------------------------- */

  bookings: {
    patient: r.one.patients({
      from: r.bookings.patientId,
      to: r.patients.id,
    }),

    slot: r.one.slots({
      from: r.bookings.slotId,
      to: r.slots.id,
    }),

    cancelledByUser: r.one.user({
      from: r.bookings.cancelledBy,
      to: r.user.id,
    }),

    statusHistory: r.many.bookingStatusHistory(),
  },

  bookingStatusHistory: {
    booking: r.one.bookings({
      from: r.bookingStatusHistory.bookingId,
      to: r.bookings.id,
    }),

    changedByUser: r.one.user({
      from: r.bookingStatusHistory.changedBy,
      to: r.user.id,
    }),
  },
}));