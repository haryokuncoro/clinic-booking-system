"use server";

import { revalidatePath } from "next/cache";
import { and, asc, count, eq, gte, inArray, lte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clinics, doctors, schedules, slots, bookings } from "@/db/schema";
import {
  dateRangeSchema,
  generateSlotsForDateRangeSchema,
  generateSlotsSchema,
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

export async function generateSlots(input: unknown) {
  const { scheduleId, date } = generateSlotsSchema.parse(input);

  const [schedule] = await db
    .select()
    .from(schedules)
    .where(eq(schedules.id, scheduleId))
    .limit(1);

  if (!schedule) {
    logger.error(`Schedule with ID ${scheduleId} not found for generating slots on date ${date}`);
    throw new Error("Schedule not found");
  }

  if (
    date < schedule.validFrom ||
    (schedule.validUntil && date > schedule.validUntil)
  ) {
    logger.error(`Schedule with ID ${scheduleId} is not active on date ${date}`);
    throw new Error("Schedule is not active on this date");
  }

  if (getDayOfWeek(date) !== schedule.dayOfWeek) {
    logger.error(`Schedule with ID ${scheduleId} does not apply to day of week for date ${date}`);
    throw new Error("Schedule does not apply to this day");
  }

  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);

  if (start >= end) {
    logger.error(`Schedule with ID ${scheduleId} has invalid start time ${schedule.startTime} and end time ${schedule.endTime}`);
    throw new Error("Schedule start time must be before end time");
  }

  const result = await db
    .insert(slots)
    .values({
      scheduleId: schedule.id,
      date,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      capacity: schedule.capacity,
      status: "AVAILABLE",
    })
    .onConflictDoNothing({
      target: [slots.scheduleId, slots.date],
    });

  revalidatePath(PATH);

  return {
    success: true,
    created: result.rowCount ?? 0,
  };
}

export async function getSlotsByDate(date: string) {
  const parsedDate = z.string().date().parse(date);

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
    .innerJoin(schedules, eq(slots.scheduleId, schedules.id))
    .innerJoin(doctors, eq(schedules.doctorId, doctors.id))
    .innerJoin(clinics, eq(schedules.clinicId, clinics.id))
    .where(eq(slots.date, parsedDate))
    .orderBy(asc(slots.startTime));
}

export async function getSlotsBySchedule(scheduleId: string, date: string) {
  const id = z.uuid().parse(scheduleId);

  const parsedDate = z.string().date().parse(date);

  return db
    .select()
    .from(slots)
    .where(and(eq(slots.scheduleId, id), eq(slots.date, parsedDate)))
    .orderBy(asc(slots.startTime));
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


function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function getDayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}
