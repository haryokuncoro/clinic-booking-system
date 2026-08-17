"use server";

import { revalidatePath } from "next/cache";
import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  lte,
} from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { bookings, clinics, doctors, schedules, slots } from "@/db/schema";

const SLOT_DURATION_MINUTES = 15;

const ACTIVE_BOOKING_STATUSES = [
  "CONFIRMED",
  "CHECKED_IN",
  "COMPLETED",
] as const;

/**
 * Schema
 */

const generateSlotsSchema = z.object({
  scheduleId: z.uuid(),
  date: z.string().date(),
});

const generateSlotsForDateRangeSchema = z
  .object({
    startDate: z.string().date(),
    endDate: z.string().date(),
    clinicId: z.uuid().optional(),
    doctorId: z.uuid().optional(),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

const slotIdSchema = z.object({
  slotId: z.uuid(),
});

const dateRangeSchema = z
  .object({
    startDate: z.string().date(),
    endDate: z.string().date(),
    clinicId: z.uuid().optional(),
    doctorId: z.uuid().optional(),
    status: z.enum(["AVAILABLE", "BLOCKED"]).optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

/**
 * Get slots by date range.
 *
 * FULL is derived from:
 *
 *   bookingCount >= capacity
 *
 * It is intentionally not stored in slots.status.
 */
export async function getSlotsByDateRange(input: unknown) {
  const {
    startDate,
    endDate,
    clinicId,
    doctorId,
    status,
    page,
    limit,
  } = dateRangeSchema.parse(input);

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

  const [slotList, [{ total }]] = await Promise.all([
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
          inArray(
            bookings.status,
            ACTIVE_BOOKING_STATUSES,
          ),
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
      .offset((page - 1) * limit),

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

  const result = slotList.map((slot) => {
    const bookingCount = Number(slot.bookingCount);
    const availableCapacity = Math.max(
      slot.capacity - bookingCount,
      0,
    );

    return {
      ...slot,
      bookingCount,
      availableCapacity,
      isFull: bookingCount >= slot.capacity,
    };
  });

  return {
    slots: result,
    total: Number(total),
    page,
    limit,
  };
}

/**
 * Generate slots for all applicable schedules in a date range.
 *
 * Example:
 *
 * Schedule:
 *   Monday
 *   09:00 - 10:00
 *
 * Generated slots:
 *   09:00 - 09:15
 *   09:15 - 09:30
 *   09:30 - 09:45
 *   09:45 - 10:00
 */
export async function generateSlotsForDateRange(input: unknown) {
  const {
    startDate,
    endDate,
    clinicId,
    doctorId,
  } = generateSlotsForDateRangeSchema.parse(input);

  const scheduleFilters = and(
    clinicId
      ? eq(schedules.clinicId, clinicId)
      : undefined,

    doctorId
      ? eq(schedules.doctorId, doctorId)
      : undefined,
  );

  const scheduleList = await db
    .select()
    .from(schedules)
    .where(scheduleFilters);

  const values: Array<{
    scheduleId: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
    status: "AVAILABLE";
  }> = [];

  for (const schedule of scheduleList) {
    const firstDate =
      startDate > schedule.validFrom
        ? startDate
        : schedule.validFrom;

    const lastDate =
      endDate < schedule.validUntil
        ? endDate
        : schedule.validUntil;

    if (firstDate > lastDate) {
      continue;
    }

    for (
      let date = firstDate;
      date <= lastDate;
      date = addDays(date, 1)
    ) {
      if (getDayOfWeek(date) !== schedule.dayOfWeek) {
        continue;
      }

      const start = timeToMinutes(schedule.startTime);
      const end = timeToMinutes(schedule.endTime);

      for (
        let current = start;
        current + SLOT_DURATION_MINUTES <= end;
        current += SLOT_DURATION_MINUTES
      ) {
        values.push({
          scheduleId: schedule.id,
          date,
          startTime: minutesToTime(current),
          endTime: minutesToTime(
            current + SLOT_DURATION_MINUTES,
          ),
          capacity: schedule.capacity,
          status: "AVAILABLE",
        });
      }
    }
  }

  if (values.length === 0) {
    return {
      success: true,
      created: 0,
    };
  }

  /**
   * Requires a DB unique constraint:
   *
   * UNIQUE(schedule_id, date, start_time)
   *
   * This makes generation safe to run multiple times.
   */
  const result = await db
    .insert(slots)
    .values(values)
    .onConflictDoNothing();

  revalidatePath("/dashboard/slots");

  return {
    success: true,
    created: result.rowCount ?? 0,
  };
}

/**
 * Generate slots for one schedule on one date.
 */
export async function generateSlots(input: unknown) {
  const {
    scheduleId,
    date,
  } = generateSlotsSchema.parse(input);

  const [schedule] = await db
    .select()
    .from(schedules)
    .where(eq(schedules.id, scheduleId))
    .limit(1);

  if (!schedule) {
    throw new Error("Schedule not found");
  }

  /**
   * Check schedule validity.
   */
  if (
    date < schedule.validFrom ||
    date > schedule.validUntil
  ) {
    throw new Error(
      "Schedule is not active on this date",
    );
  }

  /**
   * Check day of week.
   */
  if (getDayOfWeek(date) !== schedule.dayOfWeek) {
    throw new Error(
      "Schedule does not apply to this day",
    );
  }

  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);

  if (start >= end) {
    throw new Error(
      "Schedule start time must be before end time",
    );
  }

  const values: Array<{
    scheduleId: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
    status: "AVAILABLE";
  }> = [];

  for (
    let current = start;
    current + SLOT_DURATION_MINUTES <= end;
    current += SLOT_DURATION_MINUTES
  ) {
    values.push({
      scheduleId: schedule.id,
      date,
      startTime: minutesToTime(current),
      endTime: minutesToTime(
        current + SLOT_DURATION_MINUTES,
      ),
      capacity: schedule.capacity,
      status: "AVAILABLE",
    });
  }

  if (values.length === 0) {
    return {
      success: true,
      created: 0,
    };
  }

  /**
   * Requires:
   *
   * UNIQUE(schedule_id, date, start_time)
   */
  const result = await db
    .insert(slots)
    .values(values)
    .onConflictDoNothing();

  revalidatePath("/dashboard/slots");

  return {
    success: true,
    created: result.rowCount ?? 0,
  };
}

/**
 * Get slots for a specific date.
 */
export async function getSlotsByDate(date: string) {
  const parsedDate = z
    .string()
    .date()
    .parse(date);

  return db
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
    .where(eq(slots.date, parsedDate))
    .orderBy(asc(slots.startTime));
}

/**
 * Get slots for a specific schedule and date.
 */
export async function getSlotsBySchedule(
  scheduleId: string,
  date: string,
) {
  const id = z.uuid().parse(scheduleId);

  const parsedDate = z
    .string()
    .date()
    .parse(date);

  return db
    .select()
    .from(slots)
    .where(
      and(
        eq(slots.scheduleId, id),
        eq(slots.date, parsedDate),
      ),
    )
    .orderBy(asc(slots.startTime));
}

/**
 * Block an available slot.
 */
export async function blockSlot(input: unknown) {
  const { slotId } = slotIdSchema.parse(input);

  const [slot] = await db
    .select({
      id: slots.id,
      status: slots.status,
    })
    .from(slots)
    .where(eq(slots.id, slotId))
    .limit(1);

  if (!slot) {
    throw new Error("Slot not found");
  }

  if (slot.status === "BLOCKED") {
    return {
      success: true,
      message: "Slot is already blocked",
    };
  }

  await db
    .update(slots)
    .set({
      status: "BLOCKED",
    })
    .where(
      and(
        eq(slots.id, slotId),
        eq(slots.status, "AVAILABLE"),
      ),
    );

  revalidatePath("/dashboard/slots");

  return {
    success: true,
  };
}

/**
 * Unblock a blocked slot.
 *
 * FULL is derived from bookingCount, so we don't need
 * to decide whether the slot should become AVAILABLE or FULL.
 */
export async function unblockSlot(input: unknown) {
  const { slotId } = slotIdSchema.parse(input);

  const [slot] = await db
    .select({
      id: slots.id,
      status: slots.status,
    })
    .from(slots)
    .where(eq(slots.id, slotId))
    .limit(1);

  if (!slot) {
    throw new Error("Slot not found");
  }

  if (slot.status !== "BLOCKED") {
    throw new Error(
      "Only blocked slots can be unblocked",
    );
  }

  await db
    .update(slots)
    .set({
      status: "AVAILABLE",
    })
    .where(
      and(
        eq(slots.id, slotId),
        eq(slots.status, "BLOCKED"),
      ),
    );

  revalidatePath("/dashboard/slots");

  return {
    success: true,
  };
}

/**
 * Convert HH:mm to minutes since midnight.
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time
    .split(":")
    .map(Number);

  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to HH:mm.
 */
function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    mins,
  ).padStart(2, "0")}`;
}

/**
 * Add days to a YYYY-MM-DD date.
 *
 * Uses UTC so the server's local timezone cannot
 * accidentally change the calendar date.
 */
function addDays(
  date: string,
  days: number,
): string {
  const value = new Date(
    `${date}T00:00:00Z`,
  );

  value.setUTCDate(
    value.getUTCDate() + days,
  );

  return value
    .toISOString()
    .slice(0, 10);
}

/**
 * JS:
 *   0 = Sunday
 *   1 = Monday
 *   ...
 *   6 = Saturday
 */
function getDayOfWeek(date: string): number {
  return new Date(
    `${date}T00:00:00Z`,
  ).getUTCDay();
}