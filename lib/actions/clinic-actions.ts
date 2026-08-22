"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { clinics } from "@/db/schema";
import { eq, and, ilike } from "drizzle-orm";
import z from "zod";
import { clinicSchema } from "@/lib/validations/clinic-validations";
import { logger } from "@/lib/logger";

type CreateClinicInput = z.infer<typeof clinicSchema>;
type UpdateClinicInput = z.infer<typeof clinicSchema>;

type searchParams = {
  name?: string;
  address?: string;
  page?: number;
  limit?: number;
};

const PATH = "/dashboard/clinics";

export async function getAllClinics({
  name,
  address,
  page = 1,
  limit = 10,
}: searchParams) {
  return await db
    .select()
    .from(clinics)
    .where(
      and(
        name ? ilike(clinics.name, `%${name}%`) : undefined,
        address ? ilike(clinics.address, `%${address}%`) : undefined
      )
    )
    .orderBy(clinics.name)
    .limit(limit)
    .offset((page - 1) * limit);
}

export async function createClinic(data: CreateClinicInput) {
  const clinic = await db.transaction(async (tx) => {
    const [createdClinic] = await tx.insert(clinics).values(data).returning();

    if (!createdClinic) {
      throw new Error("Failed to create clinic");
    }
    return createdClinic;
  });

  revalidatePath(PATH);
  return clinic;
}

export async function updateClinic(id: string, data: UpdateClinicInput) {
  const clinicData = data;
  const clinic = await db.transaction(async (tx) => {
    const [updatedClinic] = await tx
      .update(clinics)
      .set(clinicData)
      .where(eq(clinics.id, id))
      .returning();

    if (!updatedClinic) {
      logger.error(`Clinic with ID ${id} not found for update`);
      throw new Error("Clinic not found");
    }

    return updatedClinic;
  });

  revalidatePath(PATH);
  return clinic;
}

export async function deleteClinic(id: string) {
  const clinic = await db.delete(clinics).where(eq(clinics.id, id)).returning();
  revalidatePath(PATH);
  return clinic;
}
