import { eq } from "drizzle-orm";

import { db } from "./index";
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
   * Clinics
   * --------------------------------------------------------------------------
   */

  const [jakartaClinic] = await db
    .insert(clinics)
    .values({
      name: "ClinicCare Jakarta",
      address: "Jl. Sudirman No. 123, Jakarta",
      phone: "+62 21 1234 5678",
      openingTime: "08:00",
      closingTime: "20:00",
    })
    .onConflictDoNothing()
    .returning();

  const [southJakartaClinic] = await db
    .insert(clinics)
    .values({
      name: "ClinicCare South Jakarta",
      address: "Jl. Kemang Raya No. 45, Jakarta",
      phone: "+62 21 8765 4321",
      openingTime: "08:00",
      closingTime: "18:00",
    })
    .onConflictDoNothing()
    .returning();

  /*
   * If the seed was already executed, fetch existing clinics.
   */

  const clinicRows = await db.select().from(clinics);

  const clinic1 =
    jakartaClinic ??
    clinicRows.find(
      (clinic) => clinic.name === "ClinicCare Jakarta",
    );

  const clinic2 =
    southJakartaClinic ??
    clinicRows.find(
      (clinic) => clinic.name === "ClinicCare South Jakarta",
    );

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

  const insertedDoctors = await db
    .insert(doctors)
    .values(doctorData)
    .onConflictDoNothing()
    .returning();

  const doctorRows = await db.select().from(doctors);

  const getDoctor = (name: string) =>
    insertedDoctors.find((doctor) => doctor.name === name) ??
    doctorRows.find((doctor) => doctor.name === name);

  const doctor1 = getDoctor("dr. Budi Santoso");
  const doctor2 = getDoctor("dr. Sarah Wijaya");
  const doctor3 = getDoctor("drg. Andi Pratama");
  const doctor4 = getDoctor("dr. Maya Putri");

  if (!doctor1 || !doctor2 || !doctor3 || !doctor4) {
    throw new Error("Failed to create doctors");
  }

  /*
   * --------------------------------------------------------------------------
   * Schedules
   * --------------------------------------------------------------------------
   *
   * We use future dates so the booking UI has something useful to display.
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

  const insertedSchedules = await db
    .insert(schedules)
    .values(scheduleData)
    .returning();

  /*
   * --------------------------------------------------------------------------
   * Slots
   * --------------------------------------------------------------------------
   */

  const slotValues = [];

  for (const schedule of insertedSchedules) {
    const start = parseTime(schedule.startTime);
    const end = parseTime(schedule.endTime);

    for (
      let current = start;
      current < end;
      current += 30
    ) {
      const slotStart = formatTime(current);
      const slotEnd = formatTime(current + 30);

      slotValues.push({
        scheduleId: schedule.id,
        startTime: slotStart,
        endTime: slotEnd,
        status: "AVAILABLE" as const,
      });
    }
  }

  const insertedSlots = await db
    .insert(slots)
    .values(slotValues)
    .returning();

  /*
   * --------------------------------------------------------------------------
   * Patients
   * --------------------------------------------------------------------------
   */

  const patientData = [
    {
      name: "Haryo Pratama",
      phone: "+628123456789",
      dateOfBirth: "1993-05-12",
    },
    {
      name: "Andi Wijaya",
      phone: "+628123456780",
      dateOfBirth: "1990-08-21",
    },
    {
      name: "Siti Rahma",
      phone: "+628123456781",
      dateOfBirth: "1988-03-14",
    },
    {
      name: "Dewi Lestari",
      phone: "+628123456782",
      dateOfBirth: "1995-11-02",
    },
    {
      name: "Rizky Maulana",
      phone: "+628123456783",
      dateOfBirth: "1985-07-19",
    },
  ];

  const insertedPatients = await db
    .insert(patients)
    .values(patientData)
    .returning();

  /*
   * --------------------------------------------------------------------------
   * Sample booking
   * --------------------------------------------------------------------------
   */

  const patient = insertedPatients[0];

  const slot = insertedSlots.find(
    (slot) => slot.startTime === "09:30:00",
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
  }

  console.log("✅ Seed completed");
  console.log(`Clinics: ${clinicRows.length + 2}`);
  console.log(`Doctors: ${doctorRows.length + 4}`);
  console.log(`Schedules: ${insertedSchedules.length}`);
  console.log(`Slots: ${insertedSlots.length}`);
  console.log(`Patients: ${insertedPatients.length}`);
}

function parseTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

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