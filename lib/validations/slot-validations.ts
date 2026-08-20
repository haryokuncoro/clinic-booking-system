import { z } from "zod";

export const generateSlotsSchema = z.object({
  scheduleId: z.uuid(),
  date: z.string().date(),
});

export const generateSlotsForDateRangeSchema = z
  .object({
    startDate: z.string().date(),
    endDate: z.string().date(),
    clinicId: z.uuid().optional(),
    doctorId: z.uuid().optional(),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

export const slotIdSchema = z.object({
  slotId: z.uuid(),
});

export const dateRangeSchema = z
  .object({
    startDate: z.string().date(),
    endDate: z.string().date(),
    clinicId: z.uuid().optional(),
    doctorId: z.uuid().optional(),
    status: z.enum(["AVAILABLE", "FULL"]).optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
  })
  .refine((value) => value.startDate <= value.endDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });
