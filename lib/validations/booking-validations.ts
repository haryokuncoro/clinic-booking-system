import { z } from "zod";

export const createBookingSchema = z.object({
  patientId: z.uuid(),
  slotId: z.uuid(),
  reasonForVisit: z.string().trim().optional(),
});

export const bookingIdSchema = z.object({
  bookingId: z.uuid(),
});

export const cancelBookingSchema = z.object({
  bookingId: z.uuid(),
  cancelledBy: z.string().optional(),
  reason: z.string().trim().min(1, "Cancellation reason is required"),
});

export const rescheduleBookingSchema = z.object({
  bookingId: z.uuid(),
  newSlotId: z.uuid(),
});

export const getBookingsSchema = z.object({
  page: z.number().int().min(1).default(1),

  pageSize: z.number().int().min(1).max(100).default(20),

  doctorId: z.uuid().optional(),

  clinicId: z.uuid().optional(),

  patientId: z.uuid().optional(),

  patientSearch: z.string().trim().optional(),

  status: z
    .enum([
      "CONFIRMED",
      "CANCELLED",
      "CHECKED_IN",
      "COMPLETED",
      "NO_SHOW",
    ])
    .optional(),
});

export const getSlotsSchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),

  clinicId: z.uuid().optional(),

  doctorId: z.uuid().optional(),

  status: z
    .enum(["AVAILABLE", "FULL"])
    .optional(),

  page: z.number().int().min(1).default(1),

  limit: z.number().int().min(1).max(100).default(20),
});