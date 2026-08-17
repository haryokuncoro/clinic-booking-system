"use server";

import { revalidatePath } from "next/cache";
import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  bookings,
  clinics,
  doctors,
  patients,
  schedules,
  slots,
} from "@/db/schema";

/* -------------------------------------------------------------------------- */
/* Schemas                                                                    */
/* -------------------------------------------------------------------------- */

const createBookingSchema = z.object({
  patientId: z.uuid(),
  slotId: z.uuid(),
  reasonForVisit: z.string().trim().optional(),
  consultationFee: z.number().int().min(0),
});

const bookingIdSchema = z.object({
  bookingId: z.uuid(),
});

const cancelBookingSchema = z.object({
  bookingId: z.uuid(),
  cancelledBy: z.string().optional(),
  reason: z.string().trim().min(1, "Cancellation reason is required"),
});

const rescheduleBookingSchema = z.object({
  bookingId: z.uuid(),
  newSlotId: z.uuid(),
});

const getBookingsSchema = z.object({
  page: z.number().int().min(1).default(1),

  pageSize: z.number().int().min(1).max(100).default(20),

  doctorId: z.uuid().optional(),

  clinicId: z.uuid().optional(),

  patientId: z.uuid().optional(),

  patientSearch: z.string().trim().optional(),

  status: z
    .enum(["CONFIRMED", "CANCELLED", "CHECKED_IN", "COMPLETED", "NO_SHOW"])
    .optional(),
});

/* -------------------------------------------------------------------------- */
/* Create Booking                                                             */
/* -------------------------------------------------------------------------- */

export async function bookBooking(input: unknown) {
  const data = createBookingSchema.parse(input);

  return db.transaction(async (tx) => {
    const [slot] = await tx
      .select()
      .from(slots)
      .where(eq(slots.id, data.slotId))
      .limit(1);

    if (!slot) {
      throw new Error("Slot not found");
    }

    if (slot.status !== "AVAILABLE") {
      throw new Error("Slot is not available");
    }

    const [patient] = await tx
      .select()
      .from(patients)
      .where(eq(patients.id, data.patientId))
      .limit(1);

    if (!patient) {
      throw new Error("Patient not found");
    }

    if (!patient.isActive) {
      throw new Error("Patient is inactive");
    }

    /*
     * Because bookings.slotId is UNIQUE, one slot can only
     * have one booking.
     *
     * We still check the existing booking to provide a clearer
     * application-level error.
     */
    const existingBooking = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.slotId, data.slotId))
      .limit(1);

    if (existingBooking.length > 0) {
      throw new Error("Slot already has a booking");
    }

    const bookingCode = await generateBookingCode();

    const [booking] = await tx
      .insert(bookings)
      .values({
        bookingCode,
        patientId: data.patientId,
        slotId: data.slotId,
        status: "CONFIRMED",
        reasonForVisit: data.reasonForVisit || null,
        consultationFee: data.consultationFee,
      })
      .returning();

    /*
     * Only change the slot if it is still AVAILABLE.
     *
     * This is important for concurrent booking attempts.
     */
    const updatedSlots = await tx
      .update(slots)
      .set({
        status: "BOOKED",
      })
      .where(and(eq(slots.id, data.slotId), eq(slots.status, "AVAILABLE")))
      .returning({
        id: slots.id,
      });

    if (updatedSlots.length === 0) {
      throw new Error("Slot is no longer available");
    }

    revalidateBookingViews();

    return booking;
  });
}

export async function createBooking(input: unknown) {
  return bookBooking(input);
}

export async function getBookingFormData() {
  const [patientList, doctorList] = await Promise.all([
    db
      .select({
        id: patients.id,
        name: patients.name,
        phone: patients.phone,
      })
      .from(patients)
      .where(eq(patients.isActive, true))
      .orderBy(asc(patients.name)),
    db
      .select({ id: doctors.id, name: doctors.name })
      .from(doctors)
      .orderBy(asc(doctors.name)),
  ]);

  return { patients: patientList, doctors: doctorList };
}

export async function getAvailableBookingSlots(input: unknown) {
  const data = z
    .object({
      doctorId: z.uuid(),
      date: z.string().date(),
    })
    .parse(input);

  return db
    .select({
      id: slots.id,
      startTime: slots.startTime,
      endTime: slots.endTime,
      clinicName: clinics.name,
    })
    .from(slots)
    .innerJoin(schedules, eq(slots.scheduleId, schedules.id))
    .innerJoin(clinics, eq(schedules.clinicId, clinics.id))
    .where(
      and(
        eq(schedules.doctorId, data.doctorId),
        eq(slots.date, data.date),
        eq(slots.status, "AVAILABLE"),
      ),
    )
    .orderBy(asc(slots.startTime));
}

/* -------------------------------------------------------------------------- */
/* Get Bookings                                                               */
/* -------------------------------------------------------------------------- */

export async function getBookings(input: unknown = {}) {
  const {
    page,
    pageSize,
    doctorId,
    clinicId,
    patientId,
    patientSearch,
    status,
  } = getBookingsSchema.parse(input);

  const offset = (page - 1) * pageSize;

  const conditions = [];

  if (doctorId) {
    conditions.push(eq(schedules.doctorId, doctorId));
  }

  if (clinicId) {
    conditions.push(eq(schedules.clinicId, clinicId));
  }

  if (patientId) {
    conditions.push(eq(bookings.patientId, patientId));
  }

  if (status) {
    conditions.push(eq(bookings.status, status));
  }

  if (patientSearch) {
    conditions.push(
      or(
        ilike(patients.name, `%${patientSearch}%`),
        ilike(patients.phone, `%${patientSearch}%`),
      ),
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,

        status: bookings.status,

        reasonForVisit: bookings.reasonForVisit,

        consultationFee: bookings.consultationFee,

        checkedInAt: bookings.checkedInAt,

        cancelledAt: bookings.cancelledAt,

        cancelledBy: bookings.cancelledBy,

        cancellationReason: bookings.cancellationReason,

        createdAt: bookings.createdAt,

        updatedAt: bookings.updatedAt,

        patient: {
          id: patients.id,
          name: patients.name,
          phone: patients.phone,
        },

        doctor: {
          id: doctors.id,
          name: doctors.name,
        },

        clinic: {
          id: clinics.id,
          name: clinics.name,
        },

        slot: {
          id: slots.id,
          date: slots.date,
          startTime: slots.startTime,
          endTime: slots.endTime,
          status: slots.status,
        },
      })
      .from(bookings)
      .innerJoin(patients, eq(bookings.patientId, patients.id))
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .innerJoin(schedules, eq(slots.scheduleId, schedules.id))
      .innerJoin(doctors, eq(schedules.doctorId, doctors.id))
      .innerJoin(clinics, eq(schedules.clinicId, clinics.id))
      .where(where)
      .orderBy(slots.date, slots.startTime)
      .limit(pageSize)
      .offset(offset),

    db
      .select({
        total: count(),
      })
      .from(bookings)
      .innerJoin(patients, eq(bookings.patientId, patients.id))
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .innerJoin(schedules, eq(slots.scheduleId, schedules.id))
      .where(where),
  ]);

  const total = Number(countResult[0]?.total ?? 0);

  const totalPages = Math.ceil(total / pageSize);

  return {
    data,

    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Get Single Booking                                                         */
/* -------------------------------------------------------------------------- */

export async function getBooking(bookingId: string) {
  const id = bookingIdSchema.parse({
    bookingId,
  }).bookingId;

  const [booking] = await db
    .select({
      id: bookings.id,
      bookingCode: bookings.bookingCode,

      status: bookings.status,

      reasonForVisit: bookings.reasonForVisit,

      consultationFee: bookings.consultationFee,

      checkedInAt: bookings.checkedInAt,

      cancelledAt: bookings.cancelledAt,

      cancelledBy: bookings.cancelledBy,

      cancellationReason: bookings.cancellationReason,

      createdAt: bookings.createdAt,

      updatedAt: bookings.updatedAt,

      patient: {
        id: patients.id,
        name: patients.name,
        phone: patients.phone,
        dateOfBirth: patients.dateOfBirth,
      },

      doctor: {
        id: doctors.id,
        name: doctors.name,
        specialty: doctors.specialty,
      },

      clinic: {
        id: clinics.id,
        name: clinics.name,
        address: clinics.address,
        phone: clinics.phone,
      },

      slot: {
        id: slots.id,
        date: slots.date,
        startTime: slots.startTime,
        endTime: slots.endTime,
      },
    })
    .from(bookings)
    .innerJoin(patients, eq(bookings.patientId, patients.id))
    .innerJoin(slots, eq(bookings.slotId, slots.id))
    .innerJoin(schedules, eq(slots.scheduleId, schedules.id))
    .innerJoin(doctors, eq(schedules.doctorId, doctors.id))
    .innerJoin(clinics, eq(schedules.clinicId, clinics.id))
    .where(eq(bookings.id, id))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  return booking;
}

/* -------------------------------------------------------------------------- */
/* Cancel Booking                                                             */
/* -------------------------------------------------------------------------- */

export async function cancelBooking(input: unknown) {
  const data = cancelBookingSchema.parse(input);

  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, data.bookingId))
      .limit(1);

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (
      booking.status === "CANCELLED" ||
      booking.status === "COMPLETED" ||
      booking.status === "NO_SHOW"
    ) {
      throw new Error(`Cannot cancel booking with status ${booking.status}`);
    }

    await tx
      .update(bookings)
      .set({
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelledBy: data.cancelledBy ?? null,
        cancellationReason: data.reason,
      })
      .where(eq(bookings.id, booking.id));

    /*
     * The slot becomes available again.
     */
    const updatedSlots = await tx
      .update(slots)
      .set({
        status: "AVAILABLE",
      })
      .where(and(eq(slots.id, booking.slotId), eq(slots.status, "BOOKED")))
      .returning({ id: slots.id });

    if (updatedSlots.length === 0) {
      throw new Error("Booked slot is no longer available for cancellation");
    }

    revalidateBookingViews();

    return {
      success: true,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Check In                                                                   */
/* -------------------------------------------------------------------------- */

export async function checkInBooking(input: unknown) {
  const { bookingId } = bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status !== "CONFIRMED") {
    throw new Error("Only confirmed bookings can be checked in");
  }

  await db
    .update(bookings)
    .set({
      status: "CHECKED_IN",
      checkedInAt: new Date(),
    })
    .where(eq(bookings.id, bookingId));

  revalidateBookingViews();

  return {
    success: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Complete Booking                                                           */
/* -------------------------------------------------------------------------- */

export async function completeBooking(input: unknown) {
  const { bookingId } = bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status !== "CONFIRMED" && booking.status !== "CHECKED_IN") {
    throw new Error("Only confirmed or checked-in bookings can be completed");
  }

  await db
    .update(bookings)
    .set({
      status: "COMPLETED",
    })
    .where(eq(bookings.id, bookingId));

  revalidateBookingViews();

  return {
    success: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Mark No Show                                                               */
/* -------------------------------------------------------------------------- */

export async function markBookingNoShow(input: unknown) {
  const { bookingId } = bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status !== "CONFIRMED" && booking.status !== "CHECKED_IN") {
    throw new Error(
      "Only confirmed or checked-in bookings can be marked as no-show",
    );
  }

  await db
    .update(bookings)
    .set({
      status: "NO_SHOW",
    })
    .where(eq(bookings.id, bookingId));

  revalidatePath("/bookings");

  return {
    success: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Reschedule Booking                                                         */
/* -------------------------------------------------------------------------- */

export async function rescheduleBooking(input: unknown) {
  const data = rescheduleBookingSchema.parse(input);

  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, data.bookingId))
      .limit(1);

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.status !== "CONFIRMED" && booking.status !== "CHECKED_IN") {
      throw new Error(
        `Cannot reschedule booking with status ${booking.status}`,
      );
    }

    if (booking.slotId === data.newSlotId) {
      throw new Error("New slot must be different from current slot");
    }

    const [newSlot] = await tx
      .select()
      .from(slots)
      .where(eq(slots.id, data.newSlotId))
      .limit(1);

    if (!newSlot) {
      throw new Error("New slot not found");
    }

    if (newSlot.status !== "AVAILABLE") {
      throw new Error("New slot is not available");
    }

    /*
     * Move the booking from the old slot to the new slot.
     */

    const updatedNewSlot = await tx
      .update(slots)
      .set({
        status: "BOOKED",
      })
      .where(and(eq(slots.id, newSlot.id), eq(slots.status, "AVAILABLE")))
      .returning({
        id: slots.id,
      });

    if (updatedNewSlot.length === 0) {
      throw new Error("New slot is no longer available");
    }

    await tx
      .update(slots)
      .set({
        status: "AVAILABLE",
      })
      .where(and(eq(slots.id, booking.slotId), eq(slots.status, "BOOKED")));

    await tx
      .update(bookings)
      .set({
        slotId: newSlot.id,
      })
      .where(eq(bookings.id, booking.id));

    revalidatePath("/bookings");
    revalidatePath("/slots");

    return {
      success: true,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Generate Booking Code                                                      */
/* -------------------------------------------------------------------------- */

async function generateBookingCode() {
  const prefix = "BK";
  const timestamp = Date.now().toString(36).toUpperCase();

  return `${prefix}-${timestamp}`;
}

function revalidateBookingViews() {
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard/slots");
}
