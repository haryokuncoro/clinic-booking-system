import { auth } from "@/lib/auth";
import { db } from "@/db";
import {
  clinics,
  doctors,
  schedules,
  slots,
  patients,
  bookings,
  user,
  account,
} from "@/db/schema";


/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

async function createAuthUser(
  name: string,
  email: string,
  password: string,
) {
  const result = await auth.api.createUser({
    body: {
      name,
      email,
      password,
      role: "user"
    },
  });

  if (!result.user) {
    throw new Error(`Failed to create user: ${email}`);
  }

  return result.user;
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

async function truncateAll() {
  console.log("🧹 Truncating all tables...");
  await db.transaction(async (tx) => { 
    await tx.delete(bookings).execute();
    await tx.delete(slots).execute();
    await tx.delete(schedules).execute();
    await tx.delete(doctors).execute();
    await tx.delete(patients).execute();
    await tx.delete(clinics).execute();
    await tx.delete(account).execute();
    await tx.delete(user).execute();
  });
  console.log("🧹 All tables truncated.");
}

async function seed() {
  console.log("🌱 Starting seed...");
  await truncateAll();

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

    const randomClinic = insertedClinics[
      Math.floor(
        Math.random() *
          insertedClinics.length,
      )
    ];

    doctorUsers.push({
      user,
      clinic: randomClinic,
      specialty: data.specialty,
      experienceYears: data.experienceYears,
    });
  }


  const patientUsersData = [
  { name: "Haryo Pratama", email: "haryo.patient@example.com", password: "Password123!", phone: "081234567890", dateOfBirth: "1993-05-12" },
  { name: "Andi Setiawan", email: "andi.patient@example.com", password: "Password123!", phone: "081234567891", dateOfBirth: "1988-11-20" },
  { name: "Rina Wulandari", email: "rina.patient@example.com", password: "Password123!", phone: "081234567892", dateOfBirth: "1995-03-15" },
  { name: "Budi Santoso", email: "budi.patient@example.com", password: "Password123!", phone: "081234567893", dateOfBirth: "1991-07-08" },
  { name: "Siti Aisyah", email: "siti.patient@example.com", password: "Password123!", phone: "081234567894", dateOfBirth: "1997-01-22" },
  { name: "Agus Saputra", email: "agus.patient@example.com", password: "Password123!", phone: "081234567895", dateOfBirth: "1985-09-14" },
  { name: "Dewi Lestari", email: "dewi.patient@example.com", password: "Password123!", phone: "081234567896", dateOfBirth: "1992-12-03" },
  { name: "Rizky Hidayat", email: "rizky.patient@example.com", password: "Password123!", phone: "081234567897", dateOfBirth: "1999-06-17" },
  { name: "Nadia Putri", email: "nadia.patient@example.com", password: "Password123!", phone: "081234567898", dateOfBirth: "1996-04-28" },
  { name: "Fajar Nugroho", email: "fajar.patient@example.com", password: "Password123!", phone: "081234567899", dateOfBirth: "1990-08-11" },
  { name: "Indah Permata", email: "indah.patient@example.com", password: "Password123!", phone: "081234567900", dateOfBirth: "1994-02-09" },
  { name: "Yoga Prakoso", email: "yoga.patient@example.com", password: "Password123!", phone: "081234567901", dateOfBirth: "1987-10-30" },
  { name: "Maya Sari", email: "maya.patient@example.com", password: "Password123!", phone: "081234567902", dateOfBirth: "1998-05-18" },
  { name: "Dimas Kurniawan", email: "dimas.patient@example.com", password: "Password123!", phone: "081234567903", dateOfBirth: "1993-09-25" },
  { name: "Lina Marlina", email: "lina.patient@example.com", password: "Password123!", phone: "081234567904", dateOfBirth: "1989-01-07" },
  { name: "Arif Rahman", email: "arif.patient@example.com", password: "Password123!", phone: "081234567905", dateOfBirth: "1991-11-12" },
  { name: "Putri Maharani", email: "putri.patient@example.com", password: "Password123!", phone: "081234567906", dateOfBirth: "1997-07-21" },
  { name: "Ilham Maulana", email: "ilham.patient@example.com", password: "Password123!", phone: "081234567907", dateOfBirth: "1994-03-10" },
  { name: "Ayu Kartika", email: "ayu.patient@example.com", password: "Password123!", phone: "081234567908", dateOfBirth: "1996-12-24" },
  { name: "Bagus Wicaksono", email: "bagus.patient@example.com", password: "Password123!", phone: "081234567909", dateOfBirth: "1988-06-16" },
  { name: "Novi Anggraini", email: "novi.patient@example.com", password: "Password123!", phone: "081234567910", dateOfBirth: "1995-08-05" },
  { name: "Rudi Hartono", email: "rudi.patient@example.com", password: "Password123!", phone: "081234567911", dateOfBirth: "1986-04-13" },
  { name: "Citra Amelia", email: "citra.patient@example.com", password: "Password123!", phone: "081234567912", dateOfBirth: "1998-10-27" },
  { name: "Eko Prasetyo", email: "eko.patient@example.com", password: "Password123!", phone: "081234567913", dateOfBirth: "1992-02-15" },
  { name: "Shinta Larasati", email: "shinta.patient@example.com", password: "Password123!", phone: "081234567914", dateOfBirth: "1990-05-09" },
  { name: "Hendra Wijaya", email: "hendra.patient@example.com", password: "Password123!", phone: "081234567915", dateOfBirth: "1987-12-18" },
  { name: "Tika Ramadhani", email: "tika.patient@example.com", password: "Password123!", phone: "081234567916", dateOfBirth: "1999-09-02" },
  { name: "Yusuf Akbar", email: "yusuf.patient@example.com", password: "Password123!", phone: "081234567917", dateOfBirth: "1993-01-19" },
  { name: "Nisa Khairunnisa", email: "nisa.patient@example.com", password: "Password123!", phone: "081234567918", dateOfBirth: "1996-11-29" },
  { name: "Reza Firmansyah", email: "reza.patient@example.com", password: "Password123!", phone: "081234567919", dateOfBirth: "1991-07-04" },
  { name: "Wulan Safitri", email: "wulan.patient@example.com", password: "Password123!", phone: "081234567920", dateOfBirth: "1995-03-26" },
  { name: "Aldi Syahputra", email: "aldi.patient@example.com", password: "Password123!", phone: "081234567921", dateOfBirth: "1998-08-14" },
  { name: "Fitri Handayani", email: "fitri.patient@example.com", password: "Password123!", phone: "081234567922", dateOfBirth: "1994-06-30" },
  { name: "Bayu Pamungkas", email: "bayu.patient@example.com", password: "Password123!", phone: "081234567923", dateOfBirth: "1989-02-17" },
  { name: "Niken Puspita", email: "niken.patient@example.com", password: "Password123!", phone: "081234567924", dateOfBirth: "1997-12-08" },
  { name: "Galih Saptono", email: "galih.patient@example.com", password: "Password123!", phone: "081234567925", dateOfBirth: "1992-09-20" },
  { name: "Lutfi Hakim", email: "lutfi.patient@example.com", password: "Password123!", phone: "081234567926", dateOfBirth: "1990-04-01" },
  { name: "Vina Oktaviani", email: "vina.patient@example.com", password: "Password123!", phone: "081234567927", dateOfBirth: "1996-10-11" },
  { name: "Asep Ridwan", email: "asep.patient@example.com", password: "Password123!", phone: "081234567928", dateOfBirth: "1985-05-23" },
  { name: "Rika Melati", email: "rika.patient@example.com", password: "Password123!", phone: "081234567929", dateOfBirth: "1998-07-06" },
  { name: "Joko Susilo", email: "joko.patient@example.com", password: "Password123!", phone: "081234567930", dateOfBirth: "1984-03-27" },
  { name: "Erna Kusuma", email: "erna.patient@example.com", password: "Password123!", phone: "081234567931", dateOfBirth: "1991-11-03" },
  { name: "Rafli Ananda", email: "rafli.patient@example.com", password: "Password123!", phone: "081234567932", dateOfBirth: "1999-01-16" },
  { name: "Dian Purnama", email: "dian.patient@example.com", password: "Password123!", phone: "081234567933", dateOfBirth: "1993-06-28" },
  { name: "Iqbal Ramadhan", email: "iqbal.patient@example.com", password: "Password123!", phone: "081234567934", dateOfBirth: "1995-10-09" },
  { name: "Sarah Anindya", email: "sarah.patient@example.com", password: "Password123!", phone: "081234567935", dateOfBirth: "1997-02-20" },
  { name: "Taufik Ismail", email: "taufik.patient@example.com", password: "Password123!", phone: "081234567936", dateOfBirth: "1988-12-13" },
  { name: "Lia Nuraini", email: "lia.patient@example.com", password: "Password123!", phone: "081234567937", dateOfBirth: "1992-05-31" },
  { name: "Farhan Abdullah", email: "farhan.patient@example.com", password: "Password123!", phone: "081234567938", dateOfBirth: "1994-09-07" },
  { name: "Nabila Zahra", email: "nabila.patient@example.com", password: "Password123!", phone: "081234567939", dateOfBirth: "1998-04-22" },
  { name: "Rio Aditya", email: "rio.patient@example.com", password: "Password123!", phone: "081234567940", dateOfBirth: "1990-07-15" },
  { name: "Cindy Natalia", email: "cindy.patient@example.com", password: "Password123!", phone: "081234567941", dateOfBirth: "1996-03-01" },
  { name: "Wahyu Prabowo", email: "wahyu.patient@example.com", password: "Password123!", phone: "081234567942", dateOfBirth: "1987-08-26" },
  { name: "Intan Maharani", email: "intan.patient@example.com", password: "Password123!", phone: "081234567943", dateOfBirth: "1995-12-19" },
  { name: "Adi Nugraha", email: "adi.patient@example.com", password: "Password123!", phone: "081234567944", dateOfBirth: "1993-04-11" },
  { name: "Mega Putri", email: "mega.patient@example.com", password: "Password123!", phone: "081234567945", dateOfBirth: "1999-11-08" },
  { name: "Rangga Saputra", email: "rangga.patient@example.com", password: "Password123!", phone: "081234567946", dateOfBirth: "1991-06-25" },
  { name: "Desi Aprilia", email: "desi.patient@example.com", password: "Password123!", phone: "081234567947", dateOfBirth: "1997-09-30" },
  { name: "Fauzan Hidayat", email: "fauzan.patient@example.com", password: "Password123!", phone: "081234567948", dateOfBirth: "1994-02-12" },
  { name: "Yuni Astuti", email: "yuni.patient@example.com", password: "Password123!", phone: "081234567949", dateOfBirth: "1989-05-05" },
  { name: "Kevin Pratama", email: "kevin.patient@example.com", password: "Password123!", phone: "081234567950", dateOfBirth: "1998-10-14" },
  { name: "Melisa Salsabila", email: "melisa.patient@example.com", password: "Password123!", phone: "081234567951", dateOfBirth: "1996-01-29" },
  { name: "Gilang Ramadhan", email: "gilang.patient@example.com", password: "Password123!", phone: "081234567952", dateOfBirth: "1992-07-03" },
  { name: "Anisa Fitri", email: "anisa.patient@example.com", password: "Password123!", phone: "081234567953", dateOfBirth: "1995-08-21" },
  { name: "Surya Dharma", email: "surya.patient@example.com", password: "Password123!", phone: "081234567954", dateOfBirth: "1986-11-17" },
  { name: "Tiara Rahma", email: "tiara.patient@example.com", password: "Password123!", phone: "081234567955", dateOfBirth: "1999-03-09" },
  { name: "Doni Firmanto", email: "doni.patient@example.com", password: "Password123!", phone: "081234567956", dateOfBirth: "1991-12-01" },
  { name: "Putra Mahendra", email: "putra.patient@example.com", password: "Password123!", phone: "081234567957", dateOfBirth: "1993-05-27" },
  { name: "Rahmi Ningsih", email: "rahmi.patient@example.com", password: "Password123!", phone: "081234567958", dateOfBirth: "1997-04-18" },
  { name: "Rendra Wijaksana", email: "rendra.patient@example.com", password: "Password123!", phone: "081234567959", dateOfBirth: "1988-09-13" },
  { name: "Salsa Bella", email: "salsa.patient@example.com", password: "Password123!", phone: "081234567960", dateOfBirth: "1996-06-07" },
  { name: "Rama Prasetya", email: "rama.patient@example.com", password: "Password123!", phone: "081234567961", dateOfBirth: "1994-10-23" },
  { name: "Bella Ayuningtyas", email: "bella.patient@example.com", password: "Password123!", phone: "081234567962", dateOfBirth: "1998-02-14" },
  { name: "Alvin Kurnia", email: "alvin.patient@example.com", password: "Password123!", phone: "081234567963", dateOfBirth: "1992-08-29" },
  { name: "Nanda Puspitasari", email: "nanda.patient@example.com", password: "Password123!", phone: "081234567964", dateOfBirth: "1995-01-05" },
  { name: "Rio Saputro", email: "rio2.patient@example.com", password: "Password123!", phone: "081234567965", dateOfBirth: "1991-11-21" },
  { name: "Nina Kartika", email: "nina.patient@example.com", password: "Password123!", phone: "081234567966", dateOfBirth: "1997-07-12" },
  { name: "Ari Wibowo", email: "ari.patient@example.com", password: "Password123!", phone: "081234567967", dateOfBirth: "1985-03-08" },
  { name: "Elsa Maharani", email: "elsa.patient@example.com", password: "Password123!", phone: "081234567968", dateOfBirth: "1998-12-26" },
  { name: "Hafiz Akmal", email: "hafiz.patient@example.com", password: "Password123!", phone: "081234567969", dateOfBirth: "1993-06-10" },
  { name: "Karina Putri", email: "karina.patient@example.com", password: "Password123!", phone: "081234567970", dateOfBirth: "1996-09-01" },
  { name: "Riko Pradana", email: "riko.patient@example.com", password: "Password123!", phone: "081234567971", dateOfBirth: "1990-04-16" },
  { name: "Novi Yuliana", email: "novi2.patient@example.com", password: "Password123!", phone: "081234567972", dateOfBirth: "1995-05-24" },
  { name: "Fikri Maulana", email: "fikri.patient@example.com", password: "Password123!", phone: "081234567973", dateOfBirth: "1998-01-30" },
  { name: "Della Oktavia", email: "della.patient@example.com", password: "Password123!", phone: "081234567974", dateOfBirth: "1994-08-19" },
  { name: "Rendy Saputra", email: "rendy.patient@example.com", password: "Password123!", phone: "081234567975", dateOfBirth: "1992-10-06" },
  { name: "Yola Prameswari", email: "yola.patient@example.com", password: "Password123!", phone: "081234567976", dateOfBirth: "1997-03-28" },
  { name: "Daffa Alfarizi", email: "daffa.patient@example.com", password: "Password123!", phone: "081234567977", dateOfBirth: "1999-07-17" },
  { name: "Siska Lestari", email: "siska.patient@example.com", password: "Password123!", phone: "081234567978", dateOfBirth: "1991-02-11" },
  { name: "Reyhan Putra", email: "reyhan.patient@example.com", password: "Password123!", phone: "081234567979", dateOfBirth: "1995-11-15" },
  { name: "Monica Anggraini", email: "monica.patient@example.com", password: "Password123!", phone: "081234567980", dateOfBirth: "1998-05-04" },
  { name: "Dio Kurnia", email: "dio.patient@example.com", password: "Password123!", phone: "081234567981", dateOfBirth: "1993-09-22" },
  { name: "Lala Nurfadilah", email: "lala.patient@example.com", password: "Password123!", phone: "081234567982", dateOfBirth: "1996-12-09" },
  { name: "Aldo Prasetyo", email: "aldo.patient@example.com", password: "Password123!", phone: "081234567983", dateOfBirth: "1992-04-03" },
  { name: "Gita Permatasari", email: "gita.patient@example.com", password: "Password123!", phone: "081234567984", dateOfBirth: "1997-10-31" },
  { name: "Rizal Anwar", email: "rizal.patient@example.com", password: "Password123!", phone: "081234567985", dateOfBirth: "1989-06-18" },
  { name: "Mira Yuliani", email: "mira.patient@example.com", password: "Password123!", phone: "081234567986", dateOfBirth: "1994-01-25" },
  { name: "Faris Pradipta", email: "faris.patient@example.com", password: "Password123!", phone: "081234567987", dateOfBirth: "1998-08-08" },
  { name: "Nindy Amelia", email: "nindy.patient@example.com", password: "Password123!", phone: "081234567988", dateOfBirth: "1995-02-27" },
  { name: "Zidan Akbar", email: "zidan.patient@example.com", password: "Password123!", phone: "081234567989", dateOfBirth: "1999-11-13" },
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
  /* 3. Doctors                                                               */
  /* ------------------------------------------------------------------------ */

  const insertedDoctors = await db
    .insert(doctors)
    .values(
      doctorUsers.map(
        ({
          user,
          clinic,
          specialty,
          experienceYears,
        }) => ({
          userId: user.id,
          clinicId: clinic.id,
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
        capacity: 20,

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
        date > schedule.validUntil! 
      ) {
        continue;
      }
      slotData.push({
        scheduleId: schedule.id,
        date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        capacity: schedule.capacity,
        status: "AVAILABLE" as const,
      });
      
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