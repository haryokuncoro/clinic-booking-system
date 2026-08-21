"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Loader2 } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { getAvailableBookingSlots } from "@/lib/actions/booking-actions";
import type { Slot } from "./booking-flow";

const DAYS_AHEAD = 7;

function formatTime(time: string) {
  return time.slice(0, 5);
}

export default function ScheduleStep({
  clinicId,
  doctorId,
  slots,
  onSlotsChange,
  value,
  onChange,
}: {
  clinicId: string;
  doctorId: string;
  slots: Slot[];
  onSlotsChange: (slots: Slot[]) => void;
  value: string;
  onChange: (value: string) => void;
}) {
  const dates = useMemo(() => {
    const result: { day: string; date: string; full: string }[] = [];

    for (let i = 0; i < DAYS_AHEAD; i++) {
      const current = new Date();
      current.setDate(current.getDate() + i);

      result.push({
        day: current.toLocaleDateString("en-US", { weekday: "short" }),
        date: current.toLocaleDateString("en-US", { day: "2-digit" }),
        full: current.toISOString().slice(0, 10),
      });
    }

    return result;
  }, []);

  const [selectedDate, setSelectedDate] = useState(dates[0].full);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!doctorId) {
      onSlotsChange([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getAvailableBookingSlots({ doctorId, clinicId, date: selectedDate })
      .then((result) => {
        if (cancelled) return;
        onSlotsChange(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load slots",
        );
        onSlotsChange([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, clinicId, selectedDate]);

  return (
    <>
      <CardHeader>
        <CardTitle>Choose a schedule</CardTitle>
        <p className="text-sm text-muted-foreground">
          Select your preferred date and appointment time.
        </p>
      </CardHeader>

      <CardContent className="space-y-8">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <CalendarDays className="h-4 w-4" />
            <span className="text-sm font-medium">
              Select date
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            {dates.map((date) => {
              const active = selectedDate === date.full;

              return (
                <button
                  key={date.full}
                  type="button"
                  onClick={() => {
                    setSelectedDate(date.full);
                    onChange("");
                  }}
                  className={cn(
                    "rounded-xl border p-3 text-center transition-colors",
                    active &&
                    "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  <div className="text-xs">{date.day}</div>
                  <div className="mt-1 text-lg font-semibold">
                    {date.date}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <Clock3 className="h-4 w-4" />
            <span className="text-sm font-medium">
              Available slots
            </span>
          </div>

          {loading && (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading available slots...
            </div>
          )}

          {!loading && error && (
            <p className="py-6 text-sm text-destructive">{error}</p>
          )}

          {!loading && !error && slots.length === 0 && (
            <p className="py-6 text-sm text-muted-foreground">
              No available slots for this date. Try another date.
            </p>
          )}

          {!loading && !error && slots.length > 0 && (
            <RadioGroup
              value={value}
              onValueChange={onChange}
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
              {slots.map((slot) => (
                <label
                  key={slot.id}
                  htmlFor={slot.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-lg border p-3",
                    value === slot.id &&
                    "border-primary bg-primary/5",
                  )}
                >
                  <RadioGroupItem
                    value={slot.id}
                    id={slot.id}
                    className="sr-only"
                  />

                  <span className="text-sm font-medium">
                    {formatTime(slot.startTime)}
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        </div>
      </CardContent>
    </>
  );
}