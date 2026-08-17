"use server";

import { revalidatePath } from "next/cache";
import { and, eq, asc, count, gte, lte } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { bookings, clinics, doctors, schedules, slots } from "@/db/schema";

const generateSlotsSchema = z.object({
  scheduleId: z.uuid(),
  date: z.string().date(),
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
    status: z.enum(["AVAILABLE", "BLOCKED", "FULL"]).optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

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
    clinicId ? eq(schedules.clinicId, clinicId) : undefined,
    doctorId ? eq(schedules.doctorId, doctorId) : undefined,
    status ? eq(slots.status, status) : undefined,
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
        eq(bookings.slotId, slots.id),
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

  return {
    slots: slotList,
    total: Number(total),
    page,
    limit,
  };
}

export async function generateSlotsForDateRange(input: unknown) {
  const { startDate, endDate } = dateRangeSchema.parse(input);
  const scheduleList = await db.select().from(schedules);
  let created = 0;

  await db.transaction(async (tx) => {
    for (const schedule of scheduleList) {
      const firstDate =
        startDate > schedule.validFrom ? startDate : schedule.validFrom;
      const lastDate =
        endDate < schedule.validUntil ? endDate : schedule.validUntil;

      for (let date = firstDate; date <= lastDate; date = addDays(date, 1)) {
        if (getDayOfWeek(date) !== schedule.dayOfWeek) continue;

        const existing = await tx
          .select({ id: slots.id })
          .from(slots)
          .where(and(eq(slots.scheduleId, schedule.id), eq(slots.date, date)))
          .limit(1);

        if (existing.length > 0) continue;


        
          const value = {
            scheduleId: schedule.id,
            date,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            capacity: schedule.capacity,
            status: "AVAILABLE" as const,
          }
        

        if (value) {
          await tx.insert(slots).values(value);
          created += 1;
        }
      }
    }
  });

  revalidatePath("/dashboard/slots");
  return { success: true, created };
}

/**
 * Generate slots for one schedule on one date.
 *
 * Example:
 * schedule: 09:00 - 12:00
 * duration: 15 minutes
 *
 * Result:
 * 09:00 - 09:15
 * 09:15 - 09:30
 * ...
 * 11:45 - 12:00
 */
export async function generateSlots(input: unknown) {
  const { scheduleId, date } = generateSlotsSchema.parse(input);

  const [schedule] = await db
    .select()
    .from(schedules)
    .where(eq(schedules.id, scheduleId));

  if (!schedule) {
    throw new Error("Schedule not found");
  }

  // Check schedule validity
  if (date < schedule.validFrom || date > schedule.validUntil) {
    throw new Error("Schedule is not active on this date");
  }

  // JS: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const dayOfWeek = new Date(`${date}T00:00:00`).getDay();

  if (schedule.dayOfWeek !== dayOfWeek) {
    throw new Error("Schedule does not apply to this day");
  }

  // Prevent duplicate generation
  const existingSlots = await db
    .select()
    .from(slots)
    .where(and(eq(slots.scheduleId, scheduleId), eq(slots.date, date)));

  if (existingSlots.length > 0) {
    return {
      success: true,
      created: 0,
      message: "Slots already exist for this date",
    };
  }

  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);

  // 15 minutes for now.
  // Better later: put slot duration on schedule if it is configurable.
  const slotDuration = 15;

  const values = [];

  for (
    let current = start;
    current + slotDuration <= end;
    current += slotDuration
  ) {
    values.push({
      scheduleId: schedule.id,
      doctorId: schedule.doctorId,
      clinicId: schedule.clinicId,
      date,
      startTime: minutesToTime(current),
      endTime: minutesToTime(current + slotDuration),
      capacity: schedule.capacity,
      status: "AVAILABLE" as const,
    });
  }

  if (values.length > 0) {
    await db.insert(slots).values(values);
  }

  revalidatePath("/dashboard/slots");

  return {
    success: true,
    created: values.length,
  };
}

/**
 * Get slots for a specific date.
 */
export async function getSlotsByDate(date: string) {
  const parsedDate = z.string().date().parse(date);

  return db
    .select()
    .from(slots)
    .where(eq(slots.date, parsedDate))
    .orderBy(asc(slots.startTime));
}

/**
 * Get slots for a specific schedule and date.
 */
export async function getSlotsBySchedule(scheduleId: string, date: string) {
  const { scheduleId: id } = slotIdSchema
    .extend({
      scheduleId: z.uuid(),
    })
    .parse({ scheduleId, slotId: scheduleId });

  const parsedDate = z.string().date().parse(date);

  return db
    .select()
    .from(slots)
    .where(and(eq(slots.scheduleId, id), eq(slots.date, parsedDate)))
    .orderBy(asc(slots.startTime));
}

/**
 * Block an available slot.
 */
export async function blockSlot(input: unknown) {
  const { slotId } = slotIdSchema.parse(input);

  const [slot] = await db.select().from(slots).where(eq(slots.id, slotId));

  if (!slot) {
    throw new Error("Slot not found");
  }

  if (slot.status === "FULL") {
    throw new Error("Cannot block a fully booked slot");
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
    .where(eq(slots.id, slotId));

  revalidatePath("/dashboard/slots");

  return {
    success: true,
  };
}

/**
 * Unblock a blocked slot.
 */
export async function unblockSlot(input: unknown) {
  const { slotId } = slotIdSchema.parse(input);

  const [slot] = await db.select().from(slots).where(eq(slots.id, slotId));

  if (!slot) {
    throw new Error("Slot not found");
  }

  if (slot.status !== "BLOCKED") {
    throw new Error("Only blocked slots can be unblocked");
  }

  await db
    .update(slots)
    .set({
      status: "AVAILABLE",
    })
    .where(eq(slots.id, slotId));

  revalidatePath("/dashboard/slots");

  return {
    success: true,
  };
}

/**
 * Convert HH:mm to minutes since midnight.
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to HH:mm.
 */
function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function getDayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}
