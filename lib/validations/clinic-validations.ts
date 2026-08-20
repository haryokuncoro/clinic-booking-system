import { z } from "zod"

export const clinicSchema = z.object({
  name: z.string().min(1, "Clinic name is required"),
  address: z.string().min(1, "Clinic address is required"),
  phone: z.string().min(1, "Clinic phone number is required"),
  
});
