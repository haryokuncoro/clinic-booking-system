"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  createSchedule,
  updateSchedule,
  type ScheduleInput,
} from "@/lib/actions/schedule-actions";

type Schedule = {
  id: string;
  doctorId: string;
  clinicId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  capacity: number;
  validFrom: string;
  validUntil: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: {
    clinics: { id: string; name: string }[];
    doctors: { id: string; name: string }[];
  };
  schedule: Schedule | null;
  onSaved: () => void;
};

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
];

export function ScheduleDialog({
  open,
  onOpenChange,
  formData,
  schedule,
  onSaved,
}: Props) {
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [capacity, setCapacity] = useState(1);
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    setDoctorId(schedule?.doctorId ?? "");
    setClinicId(schedule?.clinicId ?? "");
    setSelectedDays(schedule ? [schedule.dayOfWeek] : []);
    setStartTime(schedule?.startTime?.slice(0, 5) ?? "");
    setEndTime(schedule?.endTime?.slice(0, 5) ?? "");
    setCapacity(schedule?.capacity ?? 1);
    setValidFrom(schedule?.validFrom ?? "");
    setValidUntil(schedule?.validUntil ?? "");
  }, [open, schedule]);

  function toggleDay(day: number) {
    setSelectedDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    try {
      const input: ScheduleInput = {
        doctorId,
        clinicId,
        days: selectedDays,
        startTime,
        endTime,
        capacity, 
        validFrom,
        validUntil,
      };

      if (schedule) {
        await updateSchedule(schedule.id, input);
      } else {
        await createSchedule(input);
      }

      toast.success(schedule ? "Schedule updated" : "Schedule created");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save schedule");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{schedule ? "Edit Schedule" : "Add Schedule"}</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label>Doctor</Label>

            <select
              required
              value={doctorId}
              onChange={(event) => setDoctorId(event.target.value)}
              className="w-full rounded-md border px-3 py-2"
            >
              <option value="">Select doctor</option>
              {formData.doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Clinic</Label>

            <select
              required
              value={clinicId}
              onChange={(event) => setClinicId(event.target.value)}
              className="w-full rounded-md border px-3 py-2"
            >
              <option value="">Select clinic</option>
              {formData.clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacity">
              Capacity
            </Label>

            <Input
              id="capacity"
              type="number"
              min={1}
              required
              value={capacity}
              onChange={(event) => setCapacity(Number(event.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label>Days</Label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DAYS.map((day) => (
                <label
                  key={day.value}
                  className="flex items-center gap-2"
                >
                  <Checkbox
                    checked={selectedDays.includes(day.value)}
                    onCheckedChange={() =>
                      toggleDay(day.value)
                    }
                  />

                  <span className="text-sm">
                    {day.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">
                Start Time
              </Label>

              <Input
                id="startTime"
                type="time"
                required
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endTime">
                End Time
              </Label>

              <Input
                id="endTime"
                type="time"
                required
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="validFrom">
                Valid From
              </Label>

              <Input
                id="validFrom"
                type="date"
                required
                value={validFrom}
                onChange={(event) => setValidFrom(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="validUntil">
                Valid Until
              </Label>

              <Input
                id="validUntil"
                type="date"
                required
                value={validUntil}
                onChange={(event) => setValidUntil(event.target.value)}
              />
            </div>
          </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Schedule"}
          </Button>
        </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}