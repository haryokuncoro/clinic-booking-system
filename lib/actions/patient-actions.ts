"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { patients, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { eq, and, ilike, count } from "drizzle-orm";
import z from "zod";
import { patientSchema } from "@/lib/validations/patient-validations";
import { logger } from "@/lib/logger";

type CreatePatientInput = z.infer<typeof patientSchema>;
type UpdatePatientInput = z.infer<typeof patientSchema>;

type searchParams = {
  name?: string;
  email?: string;
  phone?: string;
  page?: number;
  limit?: number;
};

const PATH = "/dashboard/patients";

export async function getAllPatients({
  name,
  email,
  phone,
  page = 1,
  limit = 10,
}: searchParams) {
  const where = and(
    name ? ilike(patients.name, `%${name}%`) : undefined,
    email ? ilike(user.email, `%${email}%`) : undefined,
    phone ? ilike(patients.phone, `%${phone}%`) : undefined,
  );
  const [data, total] = await Promise.all([
     await db
    .select(
      {
        id: patients.id,
        name: patients.name,
        userId:user.id,
        email: user.email,
        phone: patients.phone,
        dateOfBirth: patients.dateOfBirth,
        isActive: patients.isActive,
      }
    )
    .from(patients)
    .leftJoin(user, eq(patients.userId, user.id))
    .where(
      and(
        ...(where ? [where] : []),
      )
    )
    .orderBy(patients.name)
    .limit(limit)
    .offset((page - 1) * limit),
    await db
      .select({ count: count() })
      .from(patients)
      .leftJoin(user, eq(patients.userId, user.id))
      .where(
        and(
          ...(where ? [where] : []),
        )
      )
      .then((result) => result[0]?.count ?? 0),
  ]);
  return { data, total };
}

export async function createPatient(data: CreatePatientInput) {
  const user = await auth.api.createUser({
    body: {
      name: data.name,
      email: data.email!,
      password: "temporaryPassword123!",
    },
  });

  if (!user) {
    logger.error(`Failed to create user for patient with email ${data.email}`);
    throw new Error("Failed to create user");
  }
  const patientData = {
    ...data,
    userId: user.user.id,
  };
  const patient = await db.transaction(async (tx) => {

    const [createdPatient] = await tx.insert(patients).values(patientData).returning();

    if (!createdPatient) {
      logger.error(`Failed to create patient for user with ID ${user.user.id}`);
      throw new Error("Failed to create patient");
    }
    return createdPatient;
  });

  revalidatePath(PATH);
  return patient;
}

export async function updatePatient(id: string, data: UpdatePatientInput) {
  const patientData = data;
  const patient = await db.transaction(async (tx) => {
    const [updatedPatient] = await tx
      .update(patients)
      .set(patientData)
      .where(eq(patients.id, id))
      .returning();

    if (!updatedPatient) {
      logger.error(`Patient with ID ${id} not found for update`);
      throw new Error("Patient not found");
    }

    return updatedPatient;
  });

  revalidatePath(PATH);
  return patient;
}

export async function deactivatePatient(id: string) {
  const patient = await db.transaction(async (tx) => {
    const [updatedPatient] = await tx
      .update(patients)
      .set({ isActive: false })
      .where(eq(patients.id, id))
      .returning();

    if (!updatedPatient) {
      logger.error(`Patient with ID ${id} not found for deactivation`);
      throw new Error("Patient not found");
    }
    revalidatePath(PATH);
    return updatedPatient;
  });

  return patient;
}

export async function activatePatient(id: string) {
  const patient = await db.transaction(async (tx) => {
    const [updatedPatient] = await tx
      .update(patients)
      .set({ isActive: true })
      .where(eq(patients.id, id))
      .returning();

    if (!updatedPatient) {
      logger.error(`Patient with ID ${id} not found for activation`);
      throw new Error("Patient not found");
    }
    revalidatePath(PATH);
    return updatedPatient;
  });

  return patient;
}
