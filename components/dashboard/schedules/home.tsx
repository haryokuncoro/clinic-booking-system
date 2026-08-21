"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { ScheduleDialog } from "./schedule-dialog";

type Schedule = {
    id: string;
    doctorId: string;
    doctorName: string;
    clinicId: string;
    clinicName: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    capacity: number;
    validFrom: string;
    validUntil: string;
};

type Props = {
    schedules: Schedule[];
    formData: {
        clinics: { id: string; name: string }[];
        doctors: { id: string; name: string }[];
    };
};

const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

export default function SchedulesHome({ schedules, formData }: Props) {
    const [search, setSearch] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
    const router = useRouter();

    function openCreateDialog() {
        setEditingSchedule(null);
        setDialogOpen(true);
    }

    function openEditDialog(schedule: Schedule) {
        setEditingSchedule(schedule);
        setDialogOpen(true);
    }

    const filteredSchedules = schedules.filter((schedule) =>
        DAYS[schedule.dayOfWeek]
            .toLowerCase()
            .includes(search.toLowerCase()),
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <CardTitle>Schedules</CardTitle>
                        <p className="text-sm text-muted-foreground">
                            Manage doctor schedules and availability.
                        </p>
                    </div>

                    <Button onClick={openCreateDialog}>
                        <Plus />
                        Add Schedule
                    </Button>
                </div>
            </CardHeader>

            <CardContent>
                <div className="mb-4">
                    <Input
                        placeholder="Search by day..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="max-w-sm"
                    />
                </div>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Doctor</TableHead>
                            <TableHead>Clinic</TableHead>
                            <TableHead>Day</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Capacity</TableHead>
                            <TableHead>Valid From</TableHead>
                            <TableHead>Valid Until</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {filteredSchedules.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={8}
                                    className="h-24 text-center"
                                >
                                    No schedules found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredSchedules.map((schedule) => (
                                <TableRow key={schedule.id}>
                                    <TableCell className="font-medium">
                                        {schedule.doctorName}
                                    </TableCell>

                                    <TableCell>
                                        {schedule.clinicName}
                                    </TableCell>

                                    <TableCell className="font-medium">
                                        {DAYS[schedule.dayOfWeek]}
                                    </TableCell>

                                    <TableCell>
                                        {schedule.startTime} - {schedule.endTime}
                                    </TableCell>
                                    
                                    <TableCell>
                                        {schedule.capacity}
                                    </TableCell>
                                
                                    <TableCell>
                                        {schedule.validFrom}
                                    </TableCell>

                                    <TableCell>
                                        {schedule.validUntil}
                                    </TableCell>

                                    <TableCell className="text-right">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => openEditDialog(schedule)}
                                        >
                                            Edit
                                        </Button>

                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={async () => {
                                                const { deleteSchedule } = await import("@/lib/actions/schedule-actions");
                                                await deleteSchedule(schedule.id);
                                                router.refresh();
                                            }}
                                        >
                                            Delete
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                <ScheduleDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    formData={formData}
                    schedule={editingSchedule}
                    onSaved={() => router.refresh()}
                />
            </CardContent>
        </Card>
    );
}