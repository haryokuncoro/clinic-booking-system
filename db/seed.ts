import "dotenv/config";

import { eq } from "drizzle-orm";

import { db } from "./index";
import { auth } from "../lib/auth";

import {
  bookings,
  clinics,
  doctors,
  patients,
  schedules,
  slots,
} from "./schema";

async function seed() {
  console.log("🌱 Starting seed...");

  /*
   * --------------------------------------------------------------------------
   * Better Auth User
   * --------------------------------------------------------------------------
   */

  const seedUsers = [
    {
      name: "Haryo Pratama",
      email: "haryo@mail.com",
      password: "password123",
      phone: "+628123456789",
      dateOfBirth: "1993-05-12",
    },
    {
      name: "Andi Wijaya",
      email: "andi@mail.com",
      password: "password123",
      phone: "+628123456780",
      dateOfBirth: "1990-08-21",
    },
    {
      name: "Siti Rahma",
      email: "siti@mail.com",
      password: "password123",
      phone: "+628123456781",
      dateOfBirth: "1988-03-14",
    },
    {
      name: "Dewi Lestari",
      email: "dewi@mail.com",
      password: "password123",
      phone: "+628123456782",
      dateOfBirth: "1995-11-02",
    },
    {
      name: "Rizky Maulana",
      email: "rizky@mail.com",
      password: "password123",
      phone: "+628123456783",
      dateOfBirth: "1985-07-19",
    },
  ];

  const seedPatients = [];

  for (const data of seedUsers) {
    let existingUser = await db.query.user.findFirst({
      where: {
        email: {
          eq: data.email,
        },
      },
    });

    if (!existingUser) {
      const result = await auth.api.signUpEmail({
        body: {
          name: data.name,
          email: data.email,
          password: data.password,
        },
      });

      if (!result?.user) {
        throw new Error(
          `Failed to create user: ${data.email}`,
        );
      }

      existingUser = { ...result.user, image: null };
    }

    /*
     * Create patient profile if it doesn't exist.
     */

    let patient = await db.query.patients.findFirst({
      where: {
        userId: {
          eq: existingUser.id,
        },
      },
    });

    if (!patient) {
      const [createdPatient] = await db
        .insert(patients)
        .values({
          userId: existingUser.id,
          name: data.name,
          phone: data.phone,
          dateOfBirth: data.dateOfBirth,
        })
        .returning();

      patient = createdPatient;
    }

    if (patient) {
      seedPatients.push(patient);
    }
  }

  console.log(`Users: ${seedPatients.length}`);
  console.log(`Patients: ${seedPatients.length}`);

  /*
   * --------------------------------------------------------------------------
   * Clinics
   * --------------------------------------------------------------------------
   */

  const clinicData = [
    {
      name: "ClinicCare Jakarta",
      address: "Jl. Sudirman No. 123, Jakarta",
      phone: "+62 21 1234 5678",
      openingTime: "08:00",
      closingTime: "20:00",
    },
    {
      name: "ClinicCare South Jakarta",
      address: "Jl. Kemang Raya No. 45, Jakarta",
      phone: "+62 21 8765 4321",
      openingTime: "08:00",
      closingTime: "18:00",
    },
  ];

  const clinicRows = [];

  for (const data of clinicData) {
    let clinic = await db.query.clinics.findFirst({
      where: {
        name: {
          eq: data.name,
        },
      },
    });

    if (!clinic) {
      const [createdClinic] = await db
        .insert(clinics)
        .values(data)
        .returning();

      clinic = createdClinic;
    }

    clinicRows.push(clinic);
  }

  const clinic1 = clinicRows[0];
  const clinic2 = clinicRows[1];

  if (!clinic1 || !clinic2) {
    throw new Error("Failed to create clinics");
  }

  /*
   * --------------------------------------------------------------------------
   * Doctors
   * --------------------------------------------------------------------------
   */

  const doctorData = [
    {
      name: "dr. Budi Santoso",
      specialty: "General Practitioner",
      experienceYears: 8,
      rating: 49,
    },
    {
      name: "dr. Sarah Wijaya",
      specialty: "Pediatrician",
      experienceYears: 10,
      rating: 49,
    },
    {
      name: "drg. Andi Pratama",
      specialty: "Dentist",
      experienceYears: 7,
      rating: 48,
    },
    {
      name: "dr. Maya Putri",
      specialty: "General Practitioner",
      experienceYears: 6,
      rating: 47,
    },
  ];

  const doctorRows = [];

  for (const data of doctorData) {
    let doctor = await db.query.doctors.findFirst({
      where: {
        name: {
          eq: data.name,
        },
      },
    });

    if (!doctor) {
      const [createdDoctor] = await db
        .insert(doctors)
        .values(data)
        .returning();

      doctor = createdDoctor;
    }

    doctorRows.push(doctor);
  }

  const doctor1 = doctorRows[0];
  const doctor2 = doctorRows[1];
  const doctor3 = doctorRows[2];
  const doctor4 = doctorRows[3];

  /*
   * --------------------------------------------------------------------------
   * Schedules
   * --------------------------------------------------------------------------
   */

  const scheduleData = [
    {
      clinicId: clinic1.id,
      doctorId: doctor1.id,
      date: "2026-08-17",
      startTime: "08:00",
      endTime: "12:00",
    },
    {
      clinicId: clinic1.id,
      doctorId: doctor2.id,
      date: "2026-08-17",
      startTime: "09:00",
      endTime: "13:00",
    },
    {
      clinicId: clinic1.id,
      doctorId: doctor3.id,
      date: "2026-08-18",
      startTime: "09:00",
      endTime: "13:00",
    },
    {
      clinicId: clinic2.id,
      doctorId: doctor4.id,
      date: "2026-08-17",
      startTime: "08:00",
      endTime: "12:00",
    },
    {
      clinicId: clinic2.id,
      doctorId: doctor1.id,
      date: "2026-08-18",
      startTime: "13:00",
      endTime: "17:00",
    },
  ];

  const insertedSchedules = [];

  for (const data of scheduleData) {
    let schedule = await db.query.schedules.findFirst({
      where: {
        date: {
          eq: data.date,
        },
      },
    });

    if (!schedule) {
      const [createdSchedule] = await db
        .insert(schedules)
        .values(data)
        .returning();

      schedule = createdSchedule;
    }

    insertedSchedules.push(schedule);
  }

  /*
   * --------------------------------------------------------------------------
   * Slots
   * --------------------------------------------------------------------------
   */

  const insertedSlots = [];

  for (const schedule of insertedSchedules) {
    const existingSlots = await db.query.slots.findMany({
      where: {
        scheduleId: {
          eq: schedule.id,
        },
      },
    });

    if (existingSlots.length > 0) {
      insertedSlots.push(...existingSlots);
      continue;
    }

    const start = parseTime(schedule.startTime);
    const end = parseTime(schedule.endTime);

    const slotValues = [];

    for (
      let current = start;
      current < end;
      current += 30
    ) {
      slotValues.push({
        scheduleId: schedule.id,
        startTime: formatTime(current),
        endTime: formatTime(current + 30),
        status: "AVAILABLE" as const,
      });
    }

    const createdSlots = await db
      .insert(slots)
      .values(slotValues)
      .returning();

    insertedSlots.push(...createdSlots);
  }

  /*
   * --------------------------------------------------------------------------
   * Sample Booking
   * --------------------------------------------------------------------------
   */

  const patient = seedPatients[0];

  const slot = insertedSlots.find(
    (slot) =>
      slot.startTime === "09:30:00" &&
      slot.status === "AVAILABLE",
  );

  if (patient && slot) {
    await db
      .update(slots)
      .set({
        status: "BOOKED",
      })
      .where(eq(slots.id, slot.id));

    await db
      .insert(bookings)
      .values({
        bookingCode: "CLN-20260817-000001",
        patientId: patient.id,
        slotId: slot.id,
        status: "CONFIRMED",
        consultationFee: 150000,
      })
      .onConflictDoNothing();

    console.log(
      `Booking created: CLN-20260817-000001`,
    );
  }

  /*
   * --------------------------------------------------------------------------
   * Summary
   * --------------------------------------------------------------------------
   */

  console.log("✅ Seed completed");
  console.log(`Users: ${seedPatients.length}`);
  console.log(`Patients: ${seedPatients.length}`);
  console.log(`Clinics: ${clinicRows.length}`);
  console.log(`Doctors: ${doctorRows.length}`);
  console.log(`Schedules: ${insertedSchedules.length}`);
  console.log(`Slots: ${insertedSlots.length}`);
}

function parseTime(time: string) {
  const [hours, minutes] = time
    .split(":")
    .map(Number);

  return hours * 60 + minutes;
}

function formatTime(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, "0");

  const minutes = (totalMinutes % 60)
    .toString()
    .padStart(2, "0");

  return `${hours}:${minutes}:00`;
}

seed()
  .catch((error) => {
    console.error("❌ Seed failed");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    process.exit(0);
  });