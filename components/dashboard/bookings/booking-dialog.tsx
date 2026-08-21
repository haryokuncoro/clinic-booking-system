"use client";

import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { bookBooking, getAvailableBookingSlots } from "@/lib/actions/booking-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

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
    const [isSaving, setIsSaving] = useState(false);
    const [patientOpen, setPatientOpen] = useState(false);
    const [doctorOpen, setDoctorOpen] = useState(false);
    
    function reset() {
        setPatientId("");
        setPatientQuery("");
        setDoctorId("");
        setDoctorQuery("");
        setDate("");
        setSlotId("");
        setAvailableSlots([]);
        setReasonForVisit("");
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
                    <Label>Patient</Label>

                    <Popover open={patientOpen} onOpenChange={setPatientOpen}>
                        <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={patientOpen}
                            className="w-full justify-between"
                        >
                            {patientId
                            ? (() => {
                                const patient = formData.patients.find(
                                    (p) => p.id === patientId
                                );
                                return patient
                                    ? `${patient.name} (${patient.phone})`
                                    : "Select patient";
                                })()
                            : "Select patient"}

                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[400px] p-0">
                        <Command filter={(value, search) => value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0}>
                            <CommandInput placeholder="Search patient by name or phone..." />
                            <CommandList>
                            <CommandEmpty>No patient found.</CommandEmpty>

                            <CommandGroup>
                                {formData.patients.map((patient) => (
                                <CommandItem
                                    key={patient.id}
                                    value={`${patient.name} ${patient.phone}`}
                                    onSelect={() => {
                                    setPatientId(patient.id);
                                    setPatientQuery(patient.name);
                                    setPatientOpen(false);
                                    }}
                                >
                                    <Check
                                    className={cn(
                                        "mr-2 h-4 w-4",
                                        patientId === patient.id ? "opacity-100" : "opacity-0"
                                    )}
                                    />
                                    {patient.name} ({patient.phone})
                                </CommandItem>
                                ))}
                            </CommandGroup>
                            </CommandList>
                        </Command>
                        </PopoverContent>
                    </Popover>
                    </div>
                    <div className="space-y-2">
                        <Label>Doctor</Label>

                        <Popover open={doctorOpen} onOpenChange={setDoctorOpen}>
                            <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={doctorOpen}
                                className="w-full justify-between"
                            >
                                {doctorId
                                ? formData.doctors.find((doctor) => doctor.id === doctorId)?.name ??
                                    "Select doctor"
                                : "Select doctor"}

                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                            </PopoverTrigger>

                            <PopoverContent className="w-[400px] p-0">
                            <Command>
                                <CommandInput placeholder="Search doctor by name..." />
                                <CommandList>
                                <CommandEmpty>No doctor found.</CommandEmpty>

                                <CommandGroup>
                                    {formData.doctors.map((doctor) => (
                                    <CommandItem
                                        key={doctor.id}
                                        value={doctor.name}
                                        onSelect={() => {
                                        setDoctorId(doctor.id);
                                        setDoctorQuery(doctor.name);
                                        setDoctorOpen(false);
                                        void loadSlots(doctor.id, date);
                                        }}
                                    >
                                        <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            doctorId === doctor.id ? "opacity-100" : "opacity-0"
                                        )}
                                        />
                                        {doctor.name}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                                </CommandList>
                            </Command>
                            </PopoverContent>
                        </Popover>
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
                   
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                        <Button type="submit" disabled={isSaving}>{isSaving ? "Booking..." : "Create booking"}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
