import { auth } from "@/lib/auth";
import { db } from "@/db";
import {
  clinics,
  doctors,
  schedules,
  slots,
  patients,
  bookings,
} from "@/db/schema";
import { inArray } from "drizzle-orm";


/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

async function createAuthUser(
  name: string,
  email: string,
  password: string,
) {
  const result = await auth.api.signUpEmail({
    body: {
      name,
      email,
      password,
    },
  });

  if (!result.user) {
    throw new Error(`Failed to create user: ${email}`);
  }

  return result.user;
}


function generateTimeSlots(
  startTime: string,
  endTime: string,
  durationMinutes: number,
) {
  const [startHour, startMinute] = startTime
    .split(":")
    .map(Number);

  const [endHour, endMinute] = endTime
    .split(":")
    .map(Number);

  const result = [];

  let current =
    startHour * 60 + startMinute;

  const end =
    endHour * 60 + endMinute;

  while (current + durationMinutes <= end) {
    const slotStart = current;
    const slotEnd =
      current + durationMinutes;

    result.push({
      startTime: `${String(
        Math.floor(slotStart / 60),
      ).padStart(2, "0")}:${String(
        slotStart % 60,
      ).padStart(2, "0")}:00`,

      endTime: `${String(
        Math.floor(slotEnd / 60),
      ).padStart(2, "0")}:${String(
        slotEnd % 60,
      ).padStart(2, "0")}:00`,
    });

    current += durationMinutes;
  }

  return result;
}


function getDatesInRange(
  from: string,
  until: string,
) {
  const dates: string[] = [];

  const current = new Date(`${from}T00:00:00`);
  const end = new Date(`${until}T00:00:00`);

  while (current <= end) {
    dates.push(
      current.toISOString().slice(0, 10),
    );

    current.setDate(
      current.getDate() + 1,
    );
  }

  return dates;
}

async function seed() {
  console.log("🌱 Starting seed...");

  /* ------------------------------------------------------------------------ */
  /* 1. Better Auth users                                                     */
  /* ------------------------------------------------------------------------ */

  const doctorUsersData = [
    {
      name: "Dr. Budi Santoso",
      email: "budi.doctor@example.com",
      password: "Password123!",
      specialty: "GENERAL_PRACTICE" as const,
      experienceYears: 8,
    },
    {
      name: "Dr. Siti Rahma",
      email: "siti.doctor@example.com",
      password: "Password123!",
      specialty: "PEDIATRICS" as const,
      experienceYears: 6,
    },
    {
      name: "Dr. Andi Wijaya",
      email: "andi.doctor@example.com",
      password: "Password123!",
      specialty: "DERMATOLOGY" as const,
      experienceYears: 10,
    },
  ];

  const doctorUsers = [];

  for (const data of doctorUsersData) {
    const user = await createAuthUser(
      data.name,
      data.email,
      data.password,
    );

    doctorUsers.push({
      user,
      specialty: data.specialty,
      experienceYears: data.experienceYears,
    });
  }


  const patientUsersData = [
    {
      name: "Haryo Pratama",
      email: "haryo.patient@example.com",
      password: "Password123!",
      phone: "081234567890",
      dateOfBirth: "1993-05-12",
    },
    {
      name: "Andi Setiawan",
      email: "andi.patient@example.com",
      password: "Password123!",
      phone: "081234567891",
      dateOfBirth: "1988-11-20",
    },
    {
      name: "Rina Wulandari",
      email: "rina.patient@example.com",
      password: "Password123!",
      phone: "081234567892",
      dateOfBirth: "1995-03-15",
    },
  ];

  const patientUsers = [];

  for (const data of patientUsersData) {
    const user = await createAuthUser(
      data.name,
      data.email,
      data.password,
    );

    patientUsers.push({
      user,
      phone: data.phone,
      dateOfBirth: data.dateOfBirth,
    });
  }


  /* ------------------------------------------------------------------------ */
  /* 2. Clinics                                                               */
  /* ------------------------------------------------------------------------ */

  const clinicData = [
    {
      name: "Klinik Sehat Sentosa",
      address:
        "Jl. Ahmad Yani No. 10, Pekalongan",
      phone: "0285-123456",
    },
    {
      name: "Klinik Medika Utama",
      address:
        "Jl. Dr. Sutomo No. 25, Pekalongan",
      phone: "0285-654321",
    },
  ];

  const insertedClinics = await db
    .insert(clinics)
    .values(clinicData)
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 3. Doctors                                                               */
  /* ------------------------------------------------------------------------ */

  const insertedDoctors = await db
    .insert(doctors)
    .values(
      doctorUsers.map(
        ({
          user,
          specialty,
          experienceYears,
        }) => ({
          userId: user.id,
          name: user.name,
          specialty,
          experienceYears,
        }),
      ),
    )
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 4. Patients                                                              */
  /* ------------------------------------------------------------------------ */

  const insertedPatients = await db
    .insert(patients)
    .values(
      patientUsers.map(
        ({
          user,
          phone,
          dateOfBirth,
        }) => ({
          userId: user.id,
          name: user.name,
          phone,
          dateOfBirth,
        }),
      ),
    )
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 5. Recurring schedules                                                   */
  /* ------------------------------------------------------------------------ */

  const scheduleData = [
    {
      clinicIndex: 0,
      doctorIndex: 0,
      dayOfWeek: 1, // Monday
      startTime: "09:00:00",
      endTime: "12:00:00",
    },
    {
      clinicIndex: 0,
      doctorIndex: 1,
      dayOfWeek: 2, // Tuesday
      startTime: "13:00:00",
      endTime: "16:00:00",
    },
    {
      clinicIndex: 1,
      doctorIndex: 2,
      dayOfWeek: 3, // Wednesday
      startTime: "09:00:00",
      endTime: "12:00:00",
    },
  ];

  const validFrom = "2026-08-01";
  const validUntil = "2026-12-31";

  const insertedSchedules = await db
    .insert(schedules)
    .values(
      scheduleData.map((schedule) => ({
        clinicId:
          insertedClinics[schedule.clinicIndex].id,

        doctorId:
          insertedDoctors[schedule.doctorIndex].id,

        dayOfWeek: schedule.dayOfWeek,

        startTime: schedule.startTime,

        endTime: schedule.endTime,

        validFrom,

        validUntil,
      })),
    )
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 6. Generate slots for the next 30 days                                  */
  /* ------------------------------------------------------------------------ */

  const today = new Date("2026-08-16T00:00:00");

  const slotUntil = new Date(today);

  slotUntil.setDate(
    slotUntil.getDate() + 30,
  );

  const dates = getDatesInRange(
    today.toISOString().slice(0, 10),
    slotUntil.toISOString().slice(0, 10),
  );

  const slotData = [];

  for (const schedule of insertedSchedules) {
    const timeSlots = generateTimeSlots(
      schedule.startTime,
      schedule.endTime,
      30,
    );

    for (const date of dates) {
      const dateObject = new Date(
        `${date}T00:00:00`,
      );

      const dayOfWeek =
        dateObject.getDay();

      if (
        dayOfWeek !== schedule.dayOfWeek
      ) {
        continue;
      }

      if (
        date < schedule.validFrom ||
        date > schedule.validUntil
      ) {
        continue;
      }

      for (const timeSlot of timeSlots) {
        slotData.push({
          scheduleId: schedule.id,
          date,
          startTime: timeSlot.startTime,
          endTime: timeSlot.endTime,
          status: "AVAILABLE" as const,
        });
      }
    }
  }

  const insertedSlots = await db
    .insert(slots)
    .values(slotData)
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 7. Create bookings                                                       */
  /* ------------------------------------------------------------------------ */

  const bookingCount = Math.min(
    3,
    insertedSlots.length,
    insertedPatients.length,
  );

  const bookingsToCreate = [];

  for (let i = 0; i < bookingCount; i++) {
    const slot = insertedSlots[i];
    const patient = insertedPatients[i];

    bookingsToCreate.push({
      bookingCode: `BK-${String(
        i + 1,
      ).padStart(4, "0")}`,

      patientId: patient.id,

      slotId: slot.id,

      status: "CONFIRMED" as const,

      reasonForVisit:
        "General consultation",

      consultationFee: 75000,
    });
  }

  const insertedBookings = await db
    .insert(bookings)
    .values(bookingsToCreate)
    .returning();


  /* ------------------------------------------------------------------------ */
  /* 8. Mark booked slots                                                     */
  /* ------------------------------------------------------------------------ */

  const bookedSlotIds =
    insertedBookings.map(
      (booking) => booking.slotId,
    );

  if (bookedSlotIds.length > 0) {
    await db
      .update(slots)
      .set({
        status: "BOOKED",
      })
      .where(
        inArray(
          slots.id,
          bookedSlotIds,
        ),
      );
  }

  console.log("✅ Seed completed");
}

seed()
  .catch((error) => {
    console.error(
      "❌ Seed failed:",
      error,
    );

    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });