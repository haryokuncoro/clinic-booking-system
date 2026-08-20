import { z } from "zod"

export const patientSchema = z.object({
  name: z.string().min(1, "Patient name is required"),
  email: z.string().email("Invalid email address").optional(),
  phone: z.string().min(1, "Patient phone number is required"),
  dateOfBirth: z.string().min(1, "Patient date of birth is required").optional(),
  isActive: z.boolean().optional(),
});
