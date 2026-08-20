import { z } from "zod"
import {specialtyEnum} from "@/db/schema"
export const doctorSchema = z.object({
  name: z.string().min(1, "Doctor name is required"),
  email: z.string().email("Invalid email address").min(1, "Doctor email is required"),
  clinicId: z.string().min(1, "Clinic ID is required"),
  clinicName: z.string().min(1, "Clinic name is required"),
  phone: z.string().min(1, "Doctor phone number is required"),
  specialty: z.enum(specialtyEnum.enumValues, "Doctor specialty is required"),
  
});
