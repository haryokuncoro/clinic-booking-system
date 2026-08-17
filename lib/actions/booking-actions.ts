"use server";

import { revalidatePath } from "next/cache";
import {
  and,
  asc,
  count,
  eq,
  gte,
  ilike,
  lte,
  or,
} from "drizzle-orm";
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
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const ACTIVE_BOOKING_STATUSES = [
  "CONFIRMED",
  "CHECKED_IN",
] as const;

/* -------------------------------------------------------------------------- */
/* Schemas                                                                    */
/* -------------------------------------------------------------------------- */

const createBookingSchema = z.object({
  patientId: z.uuid(),
  slotId: z.uuid(),
  reasonForVisit: z.string().trim().optional(),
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
    .enum([
      "CONFIRMED",
      "CANCELLED",
      "CHECKED_IN",
      "COMPLETED",
      "NO_SHOW",
    ])
    .optional(),
});

const getSlotsSchema = z.object({
  startDate: z.string().date(),
  endDate: z.string().date(),

  clinicId: z.uuid().optional(),

  doctorId: z.uuid().optional(),

  status: z
    .enum(["AVAILABLE", "FULL"])
    .optional(),

  page: z.number().int().min(1).default(1),

  limit: z.number().int().min(1).max(100).default(20),
});

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * A booking occupies slot capacity while it is:
 *
 * CONFIRMED
 * CHECKED_IN
 *
 * CANCELLED, COMPLETED and NO_SHOW do not occupy capacity.
 */
function activeBookingCondition() {
  return or(
    eq(bookings.status, "CONFIRMED"),
    eq(bookings.status, "CHECKED_IN"),
  );
}

function revalidateBookingViews() {
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard/slots");
}

/* -------------------------------------------------------------------------- */
/* Create Booking                                                             */
/* -------------------------------------------------------------------------- */

export async function bookBooking(input: unknown) {
  const data = createBookingSchema.parse(input);

  return db.transaction(async (tx) => {
    /*
     * Lock the slot row.
     *
     * Every booking operation must lock the slot before checking capacity.
     * This prevents two concurrent requests from both seeing the same
     * available capacity.
     */
    const [slot] = await tx
      .select()
      .from(slots)
      .where(eq(slots.id, data.slotId))
      .for("update")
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
     * Count bookings that currently consume slot capacity.
     */
    const [{ bookingCount }] = await tx
      .select({
        bookingCount: count(),
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.slotId, data.slotId),
          activeBookingCondition(),
        ),
      );

    const currentBookingCount = Number(bookingCount);

    if (currentBookingCount >= slot.capacity) {
      throw new Error("Slot is fully booked");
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
      })
      .returning();

    /*
     * Only mark the slot FULL when the newly-created booking
     * reaches the configured capacity.
     */
    if (currentBookingCount + 1 >= slot.capacity) {
      await tx
        .update(slots)
        .set({
          status: "FULL",
        })
        .where(
          and(
            eq(slots.id, data.slotId),
            eq(slots.status, "AVAILABLE"),
          ),
        );
    }

    revalidateBookingViews();

    return booking;
  });
}

export async function createBooking(input: unknown) {
  return bookBooking(input);
}

/* -------------------------------------------------------------------------- */
/* Booking Form Data                                                          */
/* -------------------------------------------------------------------------- */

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
      .select({
        id: doctors.id,
        name: doctors.name,
      })
      .from(doctors)
      .orderBy(asc(doctors.name)),
  ]);

  return {
    patients: patientList,
    doctors: doctorList,
  };
}

/* -------------------------------------------------------------------------- */
/* Get Available Booking Slots                                                */
/* -------------------------------------------------------------------------- */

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
      capacity: slots.capacity,
      clinicName: clinics.name,
    })
    .from(slots)
    .innerJoin(
      schedules,
      eq(slots.scheduleId, schedules.id),
    )
    .innerJoin(
      clinics,
      eq(schedules.clinicId, clinics.id),
    )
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
/* Get Slots By Date Range                                                    */
/* -------------------------------------------------------------------------- */

export async function getSlotsByDateRange(input: unknown) {
  const {
    startDate,
    endDate,
    clinicId,
    doctorId,
    status,
    page,
    limit,
  } = getSlotsSchema.parse(input);

  const offset = (page - 1) * limit;

  const filters = and(
    gte(slots.date, startDate),
    lte(slots.date, endDate),

    clinicId
      ? eq(schedules.clinicId, clinicId)
      : undefined,

    doctorId
      ? eq(schedules.doctorId, doctorId)
      : undefined,

    status
      ? eq(slots.status, status)
      : undefined,
  );

  const [slotList, countResult] = await Promise.all([
    db
      .select({
        id: slots.id,
        scheduleId: slots.scheduleId,
        date: slots.date,
        startTime: slots.startTime,
        endTime: slots.endTime,
        capacity: slots.capacity,
        status: slots.status,

        doctorId: doctors.id,
        doctorName: doctors.name,

        clinicId: clinics.id,
        clinicName: clinics.name,

        bookingCount: count(bookings.id),
      })
      .from(slots)
      .innerJoin(
        schedules,
        eq(slots.scheduleId, schedules.id),
      )
      .innerJoin(
        doctors,
        eq(schedules.doctorId, doctors.id),
      )
      .innerJoin(
        clinics,
        eq(schedules.clinicId, clinics.id),
      )
      .leftJoin(
        bookings,
        and(
          eq(bookings.slotId, slots.id),
          activeBookingCondition(),
        ),
      )
      .where(filters)
      .groupBy(
        slots.id,
        slots.scheduleId,
        slots.date,
        slots.startTime,
        slots.endTime,
        slots.capacity,
        slots.status,

        doctors.id,
        doctors.name,

        clinics.id,
        clinics.name,
      )
      .orderBy(
        asc(slots.date),
        asc(slots.startTime),
      )
      .limit(limit)
      .offset(offset),

    db
      .select({
        total: count(),
      })
      .from(slots)
      .innerJoin(
        schedules,
        eq(slots.scheduleId, schedules.id),
      )
      .where(filters),
  ]);

  const total = Number(countResult[0]?.total ?? 0);

  const data = slotList.map((slot) => {
    const bookingCount = Number(slot.bookingCount);

    return {
      ...slot,
      bookingCount,
      availableCapacity: Math.max(
        0,
        slot.capacity - bookingCount,
      ),
    };
  });

  const totalPages = Math.ceil(total / limit);

  return {
    data,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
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
    conditions.push(
      eq(schedules.doctorId, doctorId),
    );
  }

  if (clinicId) {
    conditions.push(
      eq(schedules.clinicId, clinicId),
    );
  }

  if (patientId) {
    conditions.push(
      eq(bookings.patientId, patientId),
    );
  }

  if (status) {
    conditions.push(
      eq(bookings.status, status),
    );
  }

  if (patientSearch) {
    conditions.push(
      or(
        ilike(
          patients.name,
          `%${patientSearch}%`,
        ),
        ilike(
          patients.phone,
          `%${patientSearch}%`,
        ),
      ),
    );
  }

  const where =
    conditions.length > 0
      ? and(...conditions)
      : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,

        status: bookings.status,

        reasonForVisit: bookings.reasonForVisit,

        checkedInAt: bookings.checkedInAt,

        cancelledAt: bookings.cancelledAt,

        cancelledBy: bookings.cancelledBy,

        cancellationReason:
          bookings.cancellationReason,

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
          capacity: slots.capacity,
        },
      })
      .from(bookings)
      .innerJoin(
        patients,
        eq(bookings.patientId, patients.id),
      )
      .innerJoin(
        slots,
        eq(bookings.slotId, slots.id),
      )
      .innerJoin(
        schedules,
        eq(slots.scheduleId, schedules.id),
      )
      .innerJoin(
        doctors,
        eq(schedules.doctorId, doctors.id),
      )
      .innerJoin(
        clinics,
        eq(schedules.clinicId, clinics.id),
      )
      .where(where)
      .orderBy(
        asc(slots.date),
        asc(slots.startTime),
      )
      .limit(pageSize)
      .offset(offset),

    db
      .select({
        total: count(),
      })
      .from(bookings)
      .innerJoin(
        patients,
        eq(bookings.patientId, patients.id),
      )
      .innerJoin(
        slots,
        eq(bookings.slotId, slots.id),
      )
      .innerJoin(
        schedules,
        eq(slots.scheduleId, schedules.id),
      )
      .where(where),
  ]);

  const total = Number(
    countResult[0]?.total ?? 0,
  );

  const totalPages = Math.ceil(
    total / pageSize,
  );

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

export async function getBooking(
  bookingId: string,
) {
  const id = bookingIdSchema.parse({
    bookingId,
  }).bookingId;

  const [booking] = await db
    .select({
      id: bookings.id,
      bookingCode: bookings.bookingCode,

      status: bookings.status,

      reasonForVisit: bookings.reasonForVisit,

      checkedInAt: bookings.checkedInAt,

      cancelledAt: bookings.cancelledAt,

      cancelledBy: bookings.cancelledBy,

      cancellationReason:
        bookings.cancellationReason,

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
        capacity: slots.capacity,
      },
    })
    .from(bookings)
    .innerJoin(
      patients,
      eq(bookings.patientId, patients.id),
    )
    .innerJoin(
      slots,
      eq(bookings.slotId, slots.id),
    )
    .innerJoin(
      schedules,
      eq(slots.scheduleId, schedules.id),
    )
    .innerJoin(
      doctors,
      eq(schedules.doctorId, doctors.id),
    )
    .innerJoin(
      clinics,
      eq(schedules.clinicId, clinics.id),
    )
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
    /*
     * Find the booking and its slot.
     */
    const [booking] = await tx
      .select({
        id: bookings.id,
        slotId: bookings.slotId,
        status: bookings.status,
        slotCapacity: slots.capacity,
      })
      .from(bookings)
      .innerJoin(
        slots,
        eq(bookings.slotId, slots.id),
      )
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
      throw new Error(
        `Cannot cancel booking with status ${booking.status}`,
      );
    }

    /*
     * Lock the slot before changing booking status.
     *
     * This keeps booking and capacity updates serialized.
     */
    const [slot] = await tx
      .select()
      .from(slots)
      .where(eq(slots.id, booking.slotId))
      .for("update")
      .limit(1);

    if (!slot) {
      throw new Error("Slot not found");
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
     * Recalculate active bookings after cancellation.
     */
    const [{ bookingCount }] = await tx
      .select({
        bookingCount: count(),
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.slotId, booking.slotId),
          activeBookingCondition(),
        ),
      );

    const currentBookingCount = Number(
      bookingCount,
    );

    await tx
      .update(slots)
      .set({
        status:
          currentBookingCount >= slot.capacity
            ? "FULL"
            : "AVAILABLE",
      })
      .where(eq(slots.id, slot.id));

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
  const { bookingId } =
    bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status !== "CONFIRMED") {
    throw new Error(
      "Only confirmed bookings can be checked in",
    );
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
  const { bookingId } =
    bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (
    booking.status !== "CONFIRMED" &&
    booking.status !== "CHECKED_IN"
  ) {
    throw new Error(
      "Only confirmed or checked-in bookings can be completed",
    );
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

export async function markBookingNoShow(
  input: unknown,
) {
  const { bookingId } =
    bookingIdSchema.parse(input);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (
    booking.status !== "CONFIRMED" &&
    booking.status !== "CHECKED_IN"
  ) {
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

  revalidateBookingViews();

  return {
    success: true,
  };
}

/* -------------------------------------------------------------------------- */
/* Reschedule Booking                                                         */
/* -------------------------------------------------------------------------- */

export async function rescheduleBooking(
  input: unknown,
) {
  const data =
    rescheduleBookingSchema.parse(input);

  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select({
        id: bookings.id,
        slotId: bookings.slotId,
        status: bookings.status,
      })
      .from(bookings)
      .where(eq(bookings.id, data.bookingId))
      .limit(1);

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (
      booking.status !== "CONFIRMED" &&
      booking.status !== "CHECKED_IN"
    ) {
      throw new Error(
        `Cannot reschedule booking with status ${booking.status}`,
      );
    }

    if (booking.slotId === data.newSlotId) {
      throw new Error(
        "New slot must be different from current slot",
      );
    }

    /*
     * Lock both slots in deterministic order.
     *
     * This prevents two concurrent reschedules from locking
     * the same pair of slots in opposite order.
     */
    const slotIds = [
      booking.slotId,
      data.newSlotId,
    ].sort();

    const lockedSlots = await tx
      .select()
      .from(slots)
      .where(
        or(
          eq(slots.id, slotIds[0]),
          eq(slots.id, slotIds[1]),
        ),
      )
      .orderBy(asc(slots.id))
      .for("update");

    const oldSlot = lockedSlots.find(
      (slot) => slot.id === booking.slotId,
    );

    const newSlot = lockedSlots.find(
      (slot) => slot.id === data.newSlotId,
    );

    if (!oldSlot) {
      throw new Error("Current slot not found");
    }

    if (!newSlot) {
      throw new Error("New slot not found");
    }

    /*
     * Count active bookings in the new slot.
     *
     * The current booking is still attached to the old slot,
     * so it is not included in this count.
     */
    const [{ bookingCount }] = await tx
      .select({
        bookingCount: count(),
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.slotId, newSlot.id),
          activeBookingCondition(),
        ),
      );

    const newSlotBookingCount =
      Number(bookingCount);

    if (
      newSlotBookingCount >= newSlot.capacity
    ) {
      throw new Error(
        "New slot is fully booked",
      );
    }

    /*
     * Move booking to the new slot.
     */
    await tx
      .update(bookings)
      .set({
        slotId: newSlot.id,
      })
      .where(eq(bookings.id, booking.id));

    /*
     * Recalculate new slot status.
     */
    const newSlotBookingCountAfterMove =
      newSlotBookingCount + 1;

    await tx
      .update(slots)
      .set({
        status:
          newSlotBookingCountAfterMove >=
          newSlot.capacity
            ? "FULL"
            : "AVAILABLE",
      })
      .where(eq(slots.id, newSlot.id));

    /*
     * Recalculate old slot status.
     *
     * The booking has already been moved, so count the
     * remaining active bookings.
     */
    const [{ bookingCount: oldSlotBookingCount }] =
      await tx
        .select({
          bookingCount: count(),
        })
        .from(bookings)
        .where(
          and(
            eq(bookings.slotId, oldSlot.id),
            activeBookingCondition(),
          ),
        );

    const remainingOldSlotBookings =
      Number(oldSlotBookingCount);

    await tx
      .update(slots)
      .set({
        status:
          remainingOldSlotBookings >=
          oldSlot.capacity
            ? "FULL"
            : "AVAILABLE",
      })
      .where(eq(slots.id, oldSlot.id));

    revalidateBookingViews();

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
  const timestamp = Date.now()
    .toString(36)
    .toUpperCase();

  return `${prefix}-${timestamp}`;
}