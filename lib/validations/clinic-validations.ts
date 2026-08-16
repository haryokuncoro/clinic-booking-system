import { z } from "zod"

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
