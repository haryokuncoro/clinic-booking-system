"use client";

import { useState } from "react";
import { CalendarDays, Clock3 } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
const slots = [
  { id: "slot-1", time: "09:00 AM", available: true },
  { id: "slot-2", time: "10:00 AM", available: false },
  { id: "slot-3", time: "11:00 AM", available: true },
  { id: "slot-4", time: "01:00 PM", available: true },
  { id: "slot-5", time: "02:00 PM", available: false },
  { id: "slot-6", time: "03:00 PM", available: true },
];

export default function ScheduleStep({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const dates = [
    { day: "Mon", date: "17", full: "17 Aug 2026" },
    { day: "Tue", date: "18", full: "18 Aug 2026" },
    { day: "Wed", date: "19", full: "19 Aug 2026" },
    { day: "Thu", date: "20", full: "20 Aug 2026" },
    { day: "Fri", date: "21", full: "21 Aug 2026" },
  ];

  const [selectedDate, setSelectedDate] = useState(
    dates[0].full,
  );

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

          <div className="grid grid-cols-5 gap-2">
            {dates.map((date) => {
              const active = selectedDate === date.full;

              return (
                <button
                  key={date.full}
                  type="button"
                  onClick={() => setSelectedDate(date.full)}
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
                  !slot.available &&
                    "cursor-not-allowed opacity-40",
                  value === slot.id &&
                    "border-primary bg-primary/5",
                )}
              >
                <RadioGroupItem
                  value={slot.id}
                  id={slot.id}
                  disabled={!slot.available}
                  className="sr-only"
                />

                <span className="text-sm font-medium">
                  {slot.time}
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </>
  );
}