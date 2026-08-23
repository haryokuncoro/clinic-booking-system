"use server";

import { and, count, eq, gte, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, doctors, patients, slots } from "@/db/schema";

function activeBookingCondition() {
  return or(
    eq(bookings.status, "CONFIRMED"),
    eq(bookings.status, "CHECKED_IN"),
  );
}

function toDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/* -------------------------------------------------------------------------- */
/* Dashboard Overview Stats                                                   */
/* -------------------------------------------------------------------------- */

export async function getDashboardStats() {
  const today = toDateOnly(new Date());

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);

  const monthStart = new Date();
  monthStart.setMonth(monthStart.getMonth() - 5);
  monthStart.setDate(1);

  const [
    [{ value: activePatients }],
    [{ value: activeDoctors }],
    [{ value: activeAppointments }],
    [{ value: todayAppointments }],
    weeklyRows,
    monthlyRows,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(patients)
      .where(eq(patients.isActive, true)),

    db
      .select({ value: count() })
      .from(doctors)
      .where(eq(doctors.isActive, true)),

    db
      .select({ value: count() })
      .from(bookings)
      .where(activeBookingCondition()),

    db
      .select({ value: count() })
      .from(bookings)
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .where(and(eq(slots.date, today), activeBookingCondition())),

    db
      .select({
        date: slots.date,
        total: count(bookings.id),
        completed: count(
          sql`case when ${bookings.status} = 'COMPLETED' then 1 end`,
        ),
      })
      .from(bookings)
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .where(gte(slots.date, toDateOnly(weekStart)))
      .groupBy(slots.date)
      .orderBy(slots.date),

    db
      .select({
        month: sql<string>`to_char(${slots.date}, 'YYYY-MM')`,
        total: count(bookings.id),
        completed: count(
          sql`case when ${bookings.status} = 'COMPLETED' then 1 end`,
        ),
      })
      .from(bookings)
      .innerJoin(slots, eq(bookings.slotId, slots.id))
      .where(gte(slots.date, toDateOnly(monthStart)))
      .groupBy(sql`to_char(${slots.date}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${slots.date}, 'YYYY-MM')`),
  ]);

  const weeklyByDate = new Map(
    weeklyRows.map((row) => [
      row.date,
      { total: Number(row.total), completed: Number(row.completed) },
    ]),
  );

  const weeklyReport = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dateKey = toDateOnly(date);
    const entry = weeklyByDate.get(dateKey);

    return {
      date: dateKey,
      label: WEEKDAY_LABELS[date.getDay()],
      total: entry?.total ?? 0,
      completed: entry?.completed ?? 0,
    };
  });

  const monthlyByKey = new Map(
    monthlyRows.map((row) => [
      row.month,
      { total: Number(row.total), completed: Number(row.completed) },
    ]),
  );

  const monthlyReport = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(monthStart);
    date.setMonth(monthStart.getMonth() + index);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entry = monthlyByKey.get(monthKey);

    return {
      month: monthKey,
      label: MONTH_LABELS[date.getMonth()],
      total: entry?.total ?? 0,
      completed: entry?.completed ?? 0,
    };
  });

  return {
    activePatients: Number(activePatients),
    activeDoctors: Number(activeDoctors),
    activeAppointments: Number(activeAppointments),
    todayAppointments: Number(todayAppointments),
    weeklyReport,
    monthlyReport,
  };
}
