"use server";

import { revalidatePath } from "next/cache";
import { and, eq, lte, gte, or, isNull } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { schedules, clinics, doctors } from "@/db/schema";

const scheduleInputSchema = z
  .object({
    doctorId: z.uuid(),
    clinicId: z.uuid(),
    capacity: z.number().int().min(1, "Capacity must be at least 1"),
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1, "At least one day must be selected")
      .refine(
        (days) => new Set(days).size === days.length,
        "Each day can only be selected once",
      ),

    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid start time"),

    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid end time"),

    validFrom: z.string().date("Invalid valid from date"),

    validUntil: z.string()
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export type ScheduleInput = z.infer<typeof scheduleInputSchema>;

export async function getAllSchedules({
  page = 1,
  limit = 10,
  doctorId,
  clinicId,
}: {
  page?: number;
  limit?: number;
  doctorId?: string;
  clinicId?: string;
}) {
  const today = new Date().toISOString().split("T")[0];

  return db
    .select({
      id: schedules.id,
      doctorId: schedules.doctorId,
      doctorName: doctors.name,
      clinicId: schedules.clinicId,
      clinicName: clinics.name,
      dayOfWeek: schedules.dayOfWeek,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      capacity: schedules.capacity,
      validFrom: schedules.validFrom,
      validUntil: schedules.validUntil,
    })
    .from(schedules)
    .innerJoin(doctors, eq(schedules.doctorId, doctors.id))
    .innerJoin(clinics, eq(schedules.clinicId, clinics.id))
    .where(
      and(
        doctorId ? eq(schedules.doctorId, doctorId) : undefined,
        clinicId ? eq(schedules.clinicId, clinicId) : undefined,
         lte(schedules.validFrom, today),

        or(
          isNull(schedules.validUntil),
          gte(schedules.validUntil, today),
        ),
      ),
    )
    .orderBy(schedules.dayOfWeek, schedules.startTime)
    .limit(limit)
    .offset((page - 1) * limit);
}

export async function getScheduleFormData() {
  const [clinicList, doctorList] = await Promise.all([
    db.select().from(clinics).orderBy(clinics.name),
    db.select().from(doctors).orderBy(doctors.name),
  ]);

  return {
    clinics: clinicList,
    doctors: doctorList,
  };
}

export async function getScheduleById(id: string) {
  const result = await db
    .select({
      id: schedules.id,
      doctorId: schedules.doctorId,
      clinicId: schedules.clinicId,
      dayOfWeek: schedules.dayOfWeek,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      validFrom: schedules.validFrom,
      validUntil: schedules.validUntil,
    })
    .from(schedules)
    .where(eq(schedules.id, id))
    .limit(1);

  return result[0] ?? null;
}

export async function createSchedule(input: ScheduleInput) {
  const data = scheduleInputSchema.parse(input);

  await db.transaction(async (tx) => {
    await tx.insert(schedules).values(
      data.days.map((dayOfWeek) => ({
        doctorId: data.doctorId,
        clinicId: data.clinicId,
        dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        capacity: data.capacity,
        validFrom: data.validFrom,
        validUntil: data.validUntil === "" ? null : data.validUntil,
      })),
    );
  });

  revalidatePath("/dashboard/schedules");

  return {
    success: true,
  };
}

export async function updateSchedule(id: string, input: ScheduleInput) {
  const data = scheduleInputSchema.parse(input);

  await db.transaction(async (tx) => {
    await tx.delete(schedules).where(eq(schedules.id, id));

    await tx.insert(schedules).values(
      data.days.map((dayOfWeek) => ({
        doctorId: data.doctorId,
        clinicId: data.clinicId,
        dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        capacity: data.capacity,
        validFrom: data.validFrom,
        validUntil: data.validUntil,
      })),
    );
  });

  revalidatePath("/dashboard/schedules");

  return {
    success: true,
  };
}

export async function deleteSchedule(id: string) {
  const scheduleIdSchema = z.string();

  const validId = scheduleIdSchema.parse(id);

  await db.delete(schedules).where(eq(schedules.id, validId));

  revalidatePath("/dashboard/schedules");

  return {
    success: true,
  };
}
