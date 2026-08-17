"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    blockSlot,
    generateSlotsForDateRange,
    getSlotsByDateRange,
    unblockSlot,
} from "@/lib/actions/slot-actions";

type Slot = Awaited<ReturnType<typeof getSlotsByDateRange>>["slots"][number];

type Props = {
    slots: Slot[];
    total: number;
    formData: {
        clinics: { id: string; name: string }[];
        doctors: { id: string; name: string }[];
    };
    initialStartDate: string;
    initialEndDate: string;
};

const PAGE_SIZE = 20;

export default function SlotsHome({
    slots: initialSlots,
    total: initialTotal,
    formData,
    initialStartDate,
    initialEndDate,
}: Props) {
    const router = useRouter();
    const [slots, setSlots] = useState(initialSlots);
    const [total, setTotal] = useState(initialTotal);
    const [clinicId, setClinicId] = useState("");
    const [doctorId, setDoctorId] = useState("");
    const [status, setStatus] = useState("");
    const [startDate, setStartDate] = useState(initialStartDate);
    const [endDate, setEndDate] = useState(initialEndDate);
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);
    const [isPending, startTransition] = useTransition();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    useEffect(() => {
        startTransition(async () => {
            try {
                const result = await getSlotsByDateRange({
                    startDate,
                    endDate,
                    clinicId: clinicId || undefined,
                    doctorId: doctorId || undefined,
                    status: status || undefined,
                    page,
                    limit: PAGE_SIZE,
                });
                setSlots(result.slots);
                setTotal(result.total);
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Unable to load slots");
            }
        });
    }, [clinicId, doctorId, status, startDate, endDate, page, reloadKey]);

    function resetPage() {
        setPage(1);
    }

    function handleGenerate() {
        startTransition(async () => {
            try {
                const result = await generateSlotsForDateRange({ startDate, endDate });
                toast.success(`${result.created} slot${result.created === 1 ? "" : "s"} generated`);
                router.refresh();
                setPage(1);
                setReloadKey((current) => current + 1);
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Unable to generate slots");
            }
        });
    }

    function handleToggle(slot: Slot) {
        startTransition(async () => {
            try {
                if (slot.status === "BLOCKED") {
                    await unblockSlot({ slotId: slot.id });
                    toast.success("Slot unblocked");
                } else {
                    await blockSlot({ slotId: slot.id });
                    toast.success("Slot blocked");
                }
                router.refresh();
                const result = await getSlotsByDateRange({
                    startDate,
                    endDate,
                    clinicId: clinicId || undefined,
                    doctorId: doctorId || undefined,
                    status: status || undefined,
                    page,
                    limit: PAGE_SIZE,
                });
                setSlots(result.slots);
                setTotal(result.total);
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Unable to update slot");
            }
        });
    }

    return (
        <Card>
            <CardHeader className="gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <CardTitle>Slots</CardTitle>
                        <p className="text-sm text-muted-foreground">Review availability and manage blocked times.</p>
                    </div>
                    <Button onClick={handleGenerate} disabled={isPending || !startDate || !endDate}>
                        <CalendarDays />
                        {isPending ? "Working..." : "Generate Slots"}
                    </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <select value={clinicId} onChange={(event) => { setClinicId(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All clinics</option>
                        {formData.clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}
                    </select>
                    <select value={doctorId} onChange={(event) => { setDoctorId(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All doctors</option>
                        {formData.doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}
                    </select>
                    <select value={status} onChange={(event) => { setStatus(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All statuses</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="FULL">Full</option>
                        <option value="BLOCKED">Blocked</option>
                    </select>
                    <Input type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); resetPage(); }} aria-label="Start date" />
                    <Input type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); resetPage(); }} aria-label="End date" />
                </div>
            </CardHeader>

            <CardContent>
                <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
                    <span>{total} slot{total === 1 ? "" : "s"}</span>
                    <Button variant="ghost" size="sm" onClick={() => { router.refresh(); setReloadKey((current) => current + 1); }} disabled={isPending}>
                        <RefreshCw /> Refresh
                    </Button>
                </div>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Doctor</TableHead>
                                <TableHead>Clinic</TableHead>
                                <TableHead>Start</TableHead>
                                <TableHead>End</TableHead>
                                <TableHead>Capacity</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Booking Count</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {slots.length === 0 ? (
                                <TableRow><TableCell colSpan={10} className="h-24 text-center">No slots found for these filters.</TableCell></TableRow>
                            ) : slots.map((slot) => (
                                <TableRow key={slot.id}>
                                    <TableCell>{slot.date}</TableCell>
                                    <TableCell className="font-medium">{slot.doctorName}</TableCell>
                                    <TableCell>{slot.clinicName}</TableCell>
                                    <TableCell>{slot.startTime}</TableCell>
                                    <TableCell>{slot.endTime}</TableCell>
                                    <TableCell>{slot.capacity}</TableCell>
                                    <TableCell><Badge variant={slot.status === "AVAILABLE" ? "secondary" : slot.status === "BLOCKED" ? "destructive" : "default"}>{slot.status}</Badge></TableCell>
                                    <TableCell>{slot.bookingCount ?? "-"}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm" disabled={slot.status === "FULL" || isPending} onClick={() => handleToggle(slot)}>
                                            {slot.status === "BLOCKED" ? "Unblock" : "Block"}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={page <= 1 || isPending} onClick={() => setPage((current) => current - 1)}>
                            <ChevronLeft /> Previous
                        </Button>
                        <Button variant="outline" size="sm" disabled={page >= totalPages || isPending} onClick={() => setPage((current) => current + 1)}>
                            Next <ChevronRight />
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
