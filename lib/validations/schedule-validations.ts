import { z } from "zod";

export const scheduleInputSchema = z
  .object({
    doctorId: z.uuid(),
    clinicId: z.uuid(),
    capacity: z.number().int().min(1, "Capacity must be at least 1"),
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1, "At least one day must be selected")
      .refine(
        (days) => new Set(days).size === days.length,
        "Each day can only be selected once",
      ),

    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid start time"),

    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid end time"),

    validFrom: z.string().date("Invalid valid from date"),

    validUntil: z.string()
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export type ScheduleInput = z.infer<typeof scheduleInputSchema>;