"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BookingState, Clinic, Doctor, Slot } from "./booking-flow";


export default function ConfirmationStep({
  clinic,
  doctor,
  slot,
  patient,
  onConfirm,
  onReset,
}: {
  clinic?: Clinic;
  doctor?: Doctor;
  slot?: Slot;
  patient: BookingState["patient"];
  onConfirm: () => void;
  onReset: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);

  if (confirmed) {
    return (
      <div className="px-6 py-12 text-center sm:px-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Check className="h-8 w-8 text-primary" />
        </div>

        <h2 className="mt-6 text-2xl font-bold">
          Appointment booked
        </h2>

        <p className="mt-2 text-muted-foreground">
          Your appointment has been successfully booked.
        </p>

        <div className="mx-auto mt-8 max-w-md rounded-xl border bg-muted/30 p-6 text-left">
          <p className="text-sm text-muted-foreground">
            Booking code
          </p>

          <p className="mt-1 text-2xl font-bold tracking-wider">
            CLN-20260817-000123
          </p>
        </div>

        <Button
          className="mt-8"
          variant="outline"
          onClick={onReset}
        >
          Book another appointment
        </Button>
      </div>
    );
  }

  return (
    <>
      <CardHeader>
        <CardTitle>Confirm your appointment</CardTitle>
        <p className="text-sm text-muted-foreground">
          Review the details before confirming your booking.
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        <SummaryRow
          label="Clinic"
          value={clinic?.name ?? "-"}
        />

        <SummaryRow
          label="Doctor"
          value={doctor?.name ?? "-"}
          description={doctor?.specialty}
        />

        <SummaryRow
          label="Date"
          value="Monday, 17 August 2026"
        />

        <SummaryRow
          label="Time"
          value={slot?.time ?? "-"}
        />

        <SummaryRow
          label="Patient"
          value={patient.name}
          description={patient.phone}
        />

        <Separator />

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Consultation fee
          </span>

          <span className="font-semibold">
            Rp150.000
          </span>
        </div>

        <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          Please arrive 10 minutes before your appointment.
        </div>

        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            onConfirm();
            setConfirmed(true);
          }}
        >
          Confirm Booking
        </Button>
      </CardContent>
    </>
  );
}

function SummaryRow({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-6">
      <span className="text-sm text-muted-foreground">
        {label}
      </span>

      <div className="text-right">
        <p className="font-medium">{value}</p>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}