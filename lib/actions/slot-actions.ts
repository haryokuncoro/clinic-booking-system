"use server";

import { revalidatePath } from "next/cache";
import { and, asc, count, eq, gte, inArray, lte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clinics, doctors, schedules, slots, bookings } from "@/db/schema";
import {
  dateRangeSchema,
  generateSlotsForDateRangeSchema,
  slotIdSchema,
} from "@/lib/validations/slot-validations";
import { logger } from "@/lib/logger";

const ACTIVE_BOOKING_STATUSES = ["CONFIRMED", "CHECKED_IN", "COMPLETED"] as const;
const PATH = "/dashboard/slots";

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

  const offset = (page - 1) * limit;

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
      .offset(offset),

    db
      .select({
        total: count(slots.id),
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

export async function generateSlotsForDateRange(input: unknown) {
  const { startDate, endDate, clinicId, doctorId } =
    generateSlotsForDateRangeSchema.parse(input);

  const scheduleFilters = and(
    clinicId ? eq(schedules.clinicId, clinicId) : undefined,
    doctorId ? eq(schedules.doctorId, doctorId) : undefined,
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

  const LIMIT_DAYS = 7;

  for (const schedule of scheduleList) {
    const firstDate =
      startDate > schedule.validFrom
        ? startDate
        : schedule.validFrom;

    const lastDate = schedule.validUntil
      ? schedule.validUntil < endDate
        ? schedule.validUntil
        : endDate
      : addDays(firstDate, LIMIT_DAYS - 1);

    for (
      let date = firstDate;
      date <= lastDate;
      date = addDays(date, 1)
    ) {
      if (getDayOfWeek(date) !== schedule.dayOfWeek) {
        continue;
      }

      values.push({
        scheduleId: schedule.id,
        date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        capacity: schedule.capacity,
        status: "AVAILABLE",
      });
    }
  }

  if (values.length === 0) {
    return {
      success: true,
      created: 0,
    };
  }

  const result = await db
    .insert(slots)
    .values(values)
    .onConflictDoNothing({
      target: [slots.scheduleId, slots.date],
    });

  revalidatePath(PATH);

  return {
    success: true,
    created: result.rowCount ?? 0,
  };
}

export async function deleteSlot(input: unknown) {
  const { slotId } = slotIdSchema.parse(input);

  await db.transaction(async (tx) => {
    const [slot] = await tx
      .select({
        id: slots.id,
        status: slots.status,
        bookingCount: count(bookings.id),
      })
      .from(slots)
      .leftJoin(
        bookings,
        and(
          eq(bookings.slotId, slots.id),
          inArray(bookings.status, ACTIVE_BOOKING_STATUSES)
        )
      )
      .where(eq(slots.id, slotId))
      .groupBy(slots.id, slots.status)
      .limit(1);

    if (!slot) {
      logger.error(`Slot with ID ${slotId} not found for deletion`);
      throw new Error("Slot not found");
    }

    if (Number(slot.bookingCount) > 0) {
      logger.error(`Cannot delete slot with ID ${slotId} because it has active bookings`);
      throw new Error("Cannot delete slot with active bookings");
    }

    await tx.delete(slots).where(eq(slots.id, slotId));
  });

  revalidatePath(PATH);

  return {
    success: true,
  };
}


function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function getDayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}
