"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { clinicHours, clinics } from "@/db/schema";
import { eq, ilike } from "drizzle-orm";
import z from "zod";

// A clinic's hours for a single day of the week (0 = Sunday ... 6 = Saturday).
export const clinicHourSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  openingTime: z.string().min(1, "Opening time is required"),
  closingTime: z.string().min(1, "Closing time is required"),
});

export const clinicSchema = z.object({
  name: z.string().min(1, "Clinic name is required"),
  address: z.string().min(1, "Clinic address is required"),
  phone: z.string().min(1, "Clinic phone number is required"),
  // Hours now live in a separate `clinic_hours` table (one row per day),
  // not as flat openingTime/closingTime columns on `clinics`.
  hours: z
    .array(clinicHourSchema)
    .min(1, "At least one day's hours are required")
    .refine(
      (hours) =>
        new Set(hours.map((h) => h.dayOfWeek)).size === hours.length,
      "Each day of the week can only be set once",
    ),
});

type CreateClinicInput = z.infer<typeof clinicSchema>;
type UpdateClinicInput = z.infer<typeof clinicSchema>;

type searchParams = {
  name?: string;
  page?: number;
  limit?: number;
};

const PATH = "/dashboard/clinics";

export async function getAllClinics({
  name,
  page = 1,
  limit = 10,
}: searchParams) {
  return await db
    .select()
    .from(clinics)
    .where(name ? ilike(clinics.name, `%${name}%`) : undefined)
    .orderBy(clinics.name)
    .limit(limit)
    .offset((page - 1) * limit);
}

export async function getClinicById(id: string) {
  const [clinic] = await db
    .select()
    .from(clinics)
    .where(eq(clinics.id, id));

  if (!clinic) {
    return null;
  }

  const hours = await db
    .select()
    .from(clinicHours)
    .where(eq(clinicHours.clinicId, id))
    .orderBy(clinicHours.dayOfWeek);

  return { ...clinic, hours };
}

export async function createClinic(data: CreateClinicInput) {
  const { hours, ...clinicData } = data;

  const clinic = await db.transaction(async (tx) => {
    const [createdClinic] = await tx
      .insert(clinics)
      .values(clinicData)
      .returning();

    if (!createdClinic) {
      throw new Error("Failed to create clinic");
    }

    const createdHours = await tx
      .insert(clinicHours)
      .values(
        hours.map((h) => ({
          ...h,
          clinicId: createdClinic.id,
        })),
      )
      .returning();

    return { ...createdClinic, hours: createdHours };
  });

  revalidatePath(PATH);
  return clinic;
}

export async function updateClinic(id: string, data: UpdateClinicInput) {
  const { hours, ...clinicData } = data;

  const clinic = await db.transaction(async (tx) => {
    const [updatedClinic] = await tx
      .update(clinics)
      .set(clinicData)
      .where(eq(clinics.id, id))
      .returning();

    if (!updatedClinic) {
      throw new Error("Clinic not found");
    }

    // Simplest correct approach: replace all hours rather than diffing
    // day-by-day. Fine at this volume (max 7 rows per clinic).
    await tx.delete(clinicHours).where(eq(clinicHours.clinicId, id));

    const updatedHours = await tx
      .insert(clinicHours)
      .values(
        hours.map((h) => ({
          ...h,
          clinicId: id,
        })),
      )
      .returning();

    return { ...updatedClinic, hours: updatedHours };
  });

  revalidatePath(PATH);
  return clinic;
}

export async function deleteClinic(id: string) {
  // clinicHours rows cascade-delete automatically (onDelete: "cascade"
  // in the schema), so no need to delete them explicitly here.
  const clinic = await db
    .delete(clinics)
    .where(eq(clinics.id, id))
    .returning();

  revalidatePath(PATH);
  return clinic;
}