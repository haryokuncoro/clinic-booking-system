import { BookingFlow } from "@/components/booking/booking-flow";
import { getAllClinics } from "@/lib/actions/clinic-actions";
import { getDoctors } from "@/lib/actions/doctor-actions";

export type Clinic = {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  isActive: boolean;
};


export type Doctor = {
  id: string;
  name: string;
  clinicId: string;
  specialty: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
};


export default async function BookingPage() {
  const [clinics, doctors] = await Promise.all([
    getAllClinics({ page: 1, limit: 100 }),
    getDoctors(),
  ]);

  return (
    <main className="min-h-screen bg-muted/30">
      <BookingFlow clinics={clinics} doctors={doctors} />
    </main>
  );
}