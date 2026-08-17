"use client";

import { useState } from "react";
import { toast } from "sonner";

import { bookBooking, getAvailableBookingSlots } from "@/lib/actions/booking-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    formData: {
        patients: { id: string; name: string; phone: string }[];
        doctors: { id: string; name: string }[];
    };
    onSaved: () => void;
};

export function BookingDialog({ open, onOpenChange, formData, onSaved }: Props) {
    const [patientId, setPatientId] = useState("");
    const [patientQuery, setPatientQuery] = useState("");
    const [doctorId, setDoctorId] = useState("");
    const [doctorQuery, setDoctorQuery] = useState("");
    const [date, setDate] = useState("");
    const [availableSlots, setAvailableSlots] = useState<Awaited<ReturnType<typeof getAvailableBookingSlots>>>([]);
    const [slotId, setSlotId] = useState("");
    const [reasonForVisit, setReasonForVisit] = useState("");
    const [consultationFee, setConsultationFee] = useState("150000");
    const [isSaving, setIsSaving] = useState(false);

    function reset() {
        setPatientId("");
        setPatientQuery("");
        setDoctorId("");
        setDoctorQuery("");
        setDate("");
        setSlotId("");
        setAvailableSlots([]);
        setReasonForVisit("");
        setConsultationFee("150000");
    }

    async function loadSlots(nextDoctorId: string, nextDate: string) {
        setSlotId("");
        if (!nextDoctorId || !nextDate) {
            setAvailableSlots([]);
            return;
        }

        try {
            setAvailableSlots(await getAvailableBookingSlots({ doctorId: nextDoctorId, date: nextDate }));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Unable to load available slots");
            setAvailableSlots([]);
        }
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);

        try {
            const booking = await bookBooking({
                patientId,
                slotId,
                reasonForVisit,
                consultationFee: Number(consultationFee),
            });
            toast.success(`Booking ${booking.bookingCode} created`);
            onOpenChange(false);
            reset();
            onSaved();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Unable to create booking");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader><DialogTitle>New booking</DialogTitle></DialogHeader>
                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="space-y-2">
                        <Label htmlFor="booking-patient">Patient</Label>
                        <Input id="booking-patient" list="booking-patients" required value={patientQuery} onChange={(event) => { const value = event.target.value; setPatientQuery(value); setPatientId(formData.patients.find((patient) => `${patient.name} (${patient.phone})` === value)?.id ?? ""); }} placeholder="Search patient by name or phone" />
                        <datalist id="booking-patients">{formData.patients.map((patient) => <option key={patient.id} value={`${patient.name} (${patient.phone})`} />)}</datalist>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="booking-doctor">Doctor</Label>
                        <Input id="booking-doctor" list="booking-doctors" required value={doctorQuery} onChange={(event) => { const value = event.target.value; const selectedDoctorId = formData.doctors.find((doctor) => doctor.name === value)?.id ?? ""; setDoctorQuery(value); setDoctorId(selectedDoctorId); void loadSlots(selectedDoctorId, date); }} placeholder="Search doctor by name" />
                        <datalist id="booking-doctors">{formData.doctors.map((doctor) => <option key={doctor.id} value={doctor.name} />)}</datalist>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="booking-date">Date</Label>
                        <Input id="booking-date" type="date" required value={date} disabled={!doctorId} onChange={(event) => { setDate(event.target.value); void loadSlots(doctorId, event.target.value); }} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="booking-slot">Available slot</Label>
                        <select id="booking-slot" required value={slotId} disabled={!doctorId || !date || availableSlots.length === 0} onChange={(event) => setSlotId(event.target.value)} className="w-full rounded-md border px-3 py-2">
                            <option value="">{!doctorId || !date ? "Select doctor and date first" : availableSlots.length === 0 ? "No available slots" : "Select slot"}</option>
                            {availableSlots.map((slot) => <option key={slot.id} value={slot.id}>{slot.startTime}-{slot.endTime} | {slot.clinicName}</option>)}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="booking-reason">Reason for visit</Label>
                        <Textarea id="booking-reason" value={reasonForVisit} onChange={(event) => setReasonForVisit(event.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="booking-fee">Consultation fee</Label>
                        <Input id="booking-fee" type="number" min="0" step="1" required value={consultationFee} onChange={(event) => setConsultationFee(event.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                        <Button type="submit" disabled={isSaving}>{isSaving ? "Booking..." : "Create booking"}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
