"use server";

import { revalidatePath } from "next/cache";
import { and, eq, lte, gte, or, isNull, count } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { schedules, clinics, doctors } from "@/db/schema";
import { ScheduleInput, scheduleInputSchema } from "@/lib/validations/schedule-validations";
import { logger } from "@/lib/logger";

const PATH = "/dashboard/schedules";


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

  const[data, totalCount] = await Promise.all([
     db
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
    .offset((page - 1) * limit),
    db
      .select({
        count: count(schedules.id),
      })
      .from(schedules)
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
      .then((result) => result[0]?.count ?? 0), 
    
  ]);
  return {
    data,
    totalCount,
  };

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

    await tx.select().from(schedules).where(
      and(
        eq(schedules.doctorId, data.doctorId),
        eq(schedules.clinicId, data.clinicId),
        eq(schedules.dayOfWeek, data.days[0]),
        or(
          and(
            lte(schedules.startTime, data.startTime),
            gte(schedules.endTime, data.startTime),
          ),
          and(
            lte(schedules.startTime, data.endTime),
            gte(schedules.endTime, data.endTime),
          ),
          and(
            gte(schedules.startTime, data.startTime),
            lte(schedules.endTime, data.endTime),
          ),
        ),
      ),
    ).then((existingSchedules) => {
      if (existingSchedules.length > 0) {
        logger.error(`Schedule conflict detected for doctorId ${data.doctorId}, clinicId ${data.clinicId}, dayOfWeek ${data.days[0]}, startTime ${data.startTime}, endTime ${data.endTime}`);
        throw new Error("Schedule conflict detected");
      }
    });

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

  revalidatePath(PATH);

  return {
    success: true,
  };
}

export async function updateSchedule(id: string, input: ScheduleInput) {
  const data = scheduleInputSchema.parse(input);

  await db.transaction(async (tx) => {
    await tx.delete(schedules).where(eq(schedules.id, id));

    await tx.select().from(schedules).where(
      and(
        eq(schedules.doctorId, data.doctorId),
        eq(schedules.clinicId, data.clinicId),
        eq(schedules.dayOfWeek, data.days[0]),
        or(
          and(
            lte(schedules.startTime, data.startTime),
            gte(schedules.endTime, data.startTime),
          ),
          and(
            lte(schedules.startTime, data.endTime),
            gte(schedules.endTime, data.endTime),
          ),
          and(
            gte(schedules.startTime, data.startTime),
            lte(schedules.endTime, data.endTime),
          ),
        ),
      ),
    ).then((existingSchedules) => {
      if (existingSchedules.length > 0) {
        logger.error(`Schedule conflict detected for doctorId ${data.doctorId}, clinicId ${data.clinicId}, dayOfWeek ${data.days[0]}, startTime ${data.startTime}, endTime ${data.endTime}`);
        throw new Error("Schedule conflict detected");
      }
    });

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

  revalidatePath(PATH);

  return {
    success: true,
  };
}

export async function deleteSchedule(id: string) {
  const scheduleIdSchema = z.string();

  const validId = scheduleIdSchema.parse(id);

  await db.delete(schedules).where(eq(schedules.id, validId));

  revalidatePath(PATH);

  return {
    success: true,
  };
}
