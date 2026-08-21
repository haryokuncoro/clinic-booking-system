"use client";

import { useEffect, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    cancelBooking,
    checkInBooking,
    completeBooking,
    getBookings,
    markBookingNoShow,
} from "@/lib/actions/booking-actions";
import { BookingCancelDialog } from "./booking-cancel-dialog";
import { BookingDialog } from "./booking-dialog";

type Booking = Awaited<ReturnType<typeof getBookings>>["data"][number];
type Pagination = Awaited<ReturnType<typeof getBookings>>["pagination"];

type Props = {
    bookings: Booking[];
    pagination: Pagination;
    formData: {
        clinics: { id: string; name: string }[];
        doctors: { id: string; name: string }[];
    };
    bookingFormData: {
        patients: { id: string; name: string; phone: string }[];
        doctors: { id: string; name: string }[];
    };
};

const PAGE_SIZE = 20;

const statusLabels = {
    CONFIRMED: "Confirmed",
    CANCELLED: "Cancelled",
    CHECKED_IN: "Checked in",
    COMPLETED: "Completed",
    NO_SHOW: "No show",
} as const;

function statusVariant(status: Booking["status"]) {
    if (status === "CANCELLED" || status === "NO_SHOW") return "destructive" as const;
    if (status === "COMPLETED") return "default" as const;
    return "default" as const;
}

export default function BookingsHome({ bookings: initialBookings, pagination: initialPagination, formData, bookingFormData }: Props) {
    const [bookings, setBookings] = useState(initialBookings);
    const [pagination, setPagination] = useState(initialPagination);
    const [clinicId, setClinicId] = useState("");
    const [doctorId, setDoctorId] = useState("");
    const [patientSearch, setPatientSearch] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);
    const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        startTransition(async () => {
            try {
                const result = await getBookings({
                    page,
                    pageSize: PAGE_SIZE,
                    clinicId: clinicId || undefined,
                    doctorId: doctorId || undefined,
                    patientSearch: patientSearch || undefined,
                    status: status || undefined,
                });
                setBookings(result.data);
                setPagination(result.pagination);
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Unable to load bookings");
            }
        });
    }, [clinicId, doctorId, patientSearch, status, page, reloadKey]);

    function resetPage() {
        setPage(1);
    }

    async function handleCancel(reason: string) {
        if (!bookingToCancel) return;

        try {
            await cancelBooking({
                bookingId: bookingToCancel.id,
                reason,
            });
            toast.success("Booking cancelled and slot released");
            setBookingToCancel(null);
            setReloadKey((current) => current + 1);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Unable to cancel booking");
            throw error;
        }
    }

    function handleBookingStatusChange(action: (input: { bookingId: string }) => Promise<{ success: boolean }>, booking: Booking) {
        startTransition(async () => {
            try {
                await action({ bookingId: booking.id });
                toast.success("Booking status updated");
                setReloadKey((current) => current + 1);
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Unable to update booking");
            }
        });
    }

    return (
        <Card>
            <CardHeader className="gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <CardTitle>Bookings</CardTitle>
                        <p className="text-sm text-muted-foreground">Review patient appointments and booking status.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => setCreateDialogOpen(true)} disabled={isPending}>New booking</Button>
                        <Button variant="outline" size="sm" onClick={() => setReloadKey((current) => current + 1)} disabled={isPending}>
                            <RefreshCw /> Refresh
                        </Button>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <select value={clinicId} onChange={(event) => { setClinicId(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All clinics</option>
                        {formData.clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}
                    </select>
                    <select value={doctorId} onChange={(event) => { setDoctorId(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All doctors</option>
                        {formData.doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}
                    </select>
                    <Input
                        value={patientSearch}
                        onChange={(event) => { setPatientSearch(event.target.value); resetPage(); }}
                        placeholder="Search patient name or phone"
                        aria-label="Search patient name or phone"
                    />
                    <select value={status} onChange={(event) => { setStatus(event.target.value); resetPage(); }} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All statuses</option>
                        {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </div>
            </CardHeader>

            <CardContent>
                <div className="mb-3 text-sm text-muted-foreground">
                    {pagination.total} booking{pagination.total === 1 ? "" : "s"}
                </div>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Booking</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Time</TableHead>
                                <TableHead>Patient</TableHead>
                                <TableHead>Doctor</TableHead>
                                <TableHead>Clinic</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bookings.length === 0 ? (
                                <TableRow><TableCell colSpan={8} className="h-24 text-center">No bookings found for these filters.</TableCell></TableRow>
                            ) : bookings.map((booking) => (
                                <TableRow key={booking.id}>
                                    <TableCell className="font-medium">{booking.bookingCode}</TableCell>
                                    <TableCell>{booking.slot.date}</TableCell>
                                    <TableCell>{booking.slot.startTime} - {booking.slot.endTime}</TableCell>
                                    <TableCell>
                                        <div>{booking.patient.name}</div>
                                        <div className="text-xs text-muted-foreground">{booking.patient.phone}</div>
                                    </TableCell>
                                    <TableCell>{booking.doctor.name}</TableCell>
                                    <TableCell>{booking.clinic.name}</TableCell>
                                    <TableCell><Badge variant={statusVariant(booking.status)}>{statusLabels[booking.status]}</Badge></TableCell>
                                    <TableCell className="text-right">
                                        {(booking.status === "CONFIRMED" || booking.status === "CHECKED_IN") && (
                                            <div className="flex justify-end gap-1">
                                                <Button variant="secondary" size="sm" disabled={isPending} onClick={() => handleBookingStatusChange(checkInBooking, booking)}>Check-in</Button>
                                                <Button variant="secondary" size="sm" disabled={isPending} onClick={() => setBookingToCancel(booking)}>Cancel</Button>
                                                <Button variant="secondary" size="sm" disabled={isPending} onClick={() => handleBookingStatusChange(completeBooking, booking)}>Complete</Button>
                                                <Button variant="secondary" size="sm" disabled={isPending} onClick={() => handleBookingStatusChange(markBookingNoShow, booking)}>No-show</Button>
                                            </div>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={!pagination.hasPreviousPage || isPending} onClick={() => setPage((current) => current - 1)}>
                            <ChevronLeft /> Previous
                        </Button>
                        <Button variant="outline" size="sm" disabled={!pagination.hasNextPage || isPending} onClick={() => setPage((current) => current + 1)}>
                            Next <ChevronRight />
                        </Button>
                    </div>
                </div>
            </CardContent>
            <BookingCancelDialog
                booking={bookingToCancel}
                open={bookingToCancel !== null}
                onOpenChange={(open) => {
                    if (!open) setBookingToCancel(null);
                }}
                onConfirm={handleCancel}
            />
            <BookingDialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
                formData={bookingFormData}
                onSaved={() => setReloadKey((current) => current + 1)}
            />
        </Card>
    );
}
