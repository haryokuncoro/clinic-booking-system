"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { doctors, user, clinics } from "@/db/schema";
import { eq, and, ilike } from "drizzle-orm";
import z from "zod";
import { doctorSchema } from "@/lib/validations/doctor-validations";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";

const PATH = "/dashboard/doctors";

export async function getDoctors(search?: string) {
  const query = db.select(
    {
      id: doctors.id,
      name: doctors.name,
      clinicId: doctors.clinicId,
      phone: doctors.phone,
      email : user.email,
      specialty: doctors.specialty,
      isActive: doctors.isActive,
      user : {
        id: user.id,
        email: user.email,
      },
      clinic: {
        id: clinics.id,
        name: clinics.name,
      },
    }
  ).from(doctors)
  .leftJoin(user, eq(doctors.userId, user.id))
  .leftJoin(clinics, eq(doctors.clinicId, clinics.id));

  if(search) {
    query.where(
      and(
        ilike(doctors.name, `%${search}%`),
        ilike(user.email, `%${search}%`),
        ilike(clinics.name, `%${search}%`)
      )
    );
  }
     
  const result = await query.orderBy(doctors.name);
  return result;
}

export async function createDoctor(data: z.infer<typeof doctorSchema>) {
    const { name, email, clinicId, phone, specialty } = doctorSchema.parse(data);

    const user = await auth.api.createUser({
    body: {
        name: name,
        email: email,
        password: "temporaryPassword123!",
    },
    });
    if (!user) {
        logger.error(`Failed to create user for doctor with email ${email}`);
        throw new Error("Failed to create user");
    }

    const newDoctor = await db.insert(doctors).values({
        name,
        clinicId,
        phone,
        specialty,
        userId: user.user.id,
        isActive: true,
    }).returning();
    revalidatePath(PATH);
    return newDoctor;
}

export async function updateDoctor(id: string, data: z.infer<typeof doctorSchema>) {
    const { name, clinicId, phone, specialty } = doctorSchema.parse(data);

    const doctor = await db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
    if (doctor.length === 0) {
        throw new Error("Doctor not found");
    }

    const updatedDoctor = await db.update(doctors)
        .set({
            name,
            clinicId,
            phone,
            specialty,
        })
        .where(eq(doctors.id, id))
        .returning();
    revalidatePath(PATH);
    return updatedDoctor;
}

export async function deactivateDoctor(id: string) {
    const doctor = await db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
    if (doctor.length === 0) {
        logger.error(`Doctor with ID ${id} not found for deactivation`);
        throw new Error("Doctor not found");
    }

    const deletedDoctor = await db.update(doctors)
        .set({
            isActive: false,
        })
        .where(eq(doctors.id, id))
        .returning();
    revalidatePath(PATH);
    return deletedDoctor;
}   


export async function activateDoctor(id: string) {
    const doctor = await db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
    if (doctor.length === 0) {
        logger.error(`Doctor with ID ${id} not found for activation`);
        throw new Error("Doctor not found");
    }

    const activatedDoctor = await db.update(doctors)
        .set({
            isActive: true,
        })
        .where(eq(doctors.id, id))
        .returning();
    revalidatePath(PATH);
    return activatedDoctor;
} 