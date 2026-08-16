"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Stethoscope,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import ClinicStep from "./clinic-step";
import DoctorStep from "./doctor-step";
import ScheduleStep from "./schedule-step";
import PatientStep from "./patient-step";
import ConfirmationStep from "./confirmation-step";

type Step = 1 | 2 | 3 | 4 | 5;

export type Clinic = {
  id: string;
  name: string;
  address: string;
  hours: string;
};

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  experience: string;
  rating: number;
};

export type Slot = {
  id: string;
  time: string;
  available: boolean;
};

export type BookingState = {
  clinicId: string;
  doctorId: string;
  slotId: string;
  patient: {
    name: string;
    phone: string;
    dateOfBirth: string;
  };
};

export const clinics: Clinic[] = [
  {
    id: "clinic-1",
    name: "ClinicCare Jakarta",
    address: "Jl. Sudirman No. 123, Jakarta",
    hours: "08:00 - 20:00",
  },
  {
    id: "clinic-2",
    name: "ClinicCare South Jakarta",
    address: "Jl. Kemang Raya No. 45, Jakarta",
    hours: "08:00 - 18:00",
  },
];

export const doctors: Doctor[] = [
  {
    id: "doctor-1",
    name: "dr. Budi Santoso",
    specialty: "General Practitioner",
    experience: "8 years experience",
    rating: 4.9,
  },
  {
    id: "doctor-2",
    name: "dr. Sarah Wijaya",
    specialty: "Pediatrician",
    experience: "10 years experience",
    rating: 4.9,
  },
  {
    id: "doctor-3",
    name: "drg. Andi Pratama",
    specialty: "Dentist",
    experience: "7 years experience",
    rating: 4.8,
  },
];

export const slots: Slot[] = [
  { id: "slot-1", time: "09:00", available: true },
  { id: "slot-2", time: "09:30", available: true },
  { id: "slot-3", time: "10:00", available: false },
  { id: "slot-4", time: "10:30", available: true },
  { id: "slot-5", time: "11:00", available: true },
  { id: "slot-6", time: "11:30", available: false },
  { id: "slot-7", time: "13:00", available: true },
  { id: "slot-8", time: "13:30", available: true },
];

export const stepLabels = [
  "Clinic",
  "Doctor",
  "Schedule",
  "Patient",
  "Confirm",
];

export function BookingFlow() {
  const [step, setStep] = useState<Step>(1);

  const [booking, setBooking] = useState<BookingState>({
    clinicId: "",
    doctorId: "",
    slotId: "",
    patient: {
      name: "",
      phone: "",
      dateOfBirth: "",
    },
  });

  const selectedClinic = clinics.find(
    (clinic) => clinic.id === booking.clinicId,
  );

  const selectedDoctor = doctors.find(
    (doctor) => doctor.id === booking.doctorId,
  );

  const selectedSlot = slots.find(
    (slot) => slot.id === booking.slotId,
  );

  const progress = (step / 5) * 100;

  const canContinue = useMemo(() => {
    switch (step) {
      case 1:
        return Boolean(booking.clinicId);

      case 2:
        return Boolean(booking.doctorId);

      case 3:
        return Boolean(booking.slotId);

      case 4:
        return (
          booking.patient.name.trim() !== "" &&
          booking.patient.phone.trim() !== ""
        );

      case 5:
        return true;
    }
  }, [booking, step]);

  function nextStep() {
    if (!canContinue) return;

    if (step < 5) {
      setStep((current) => (current + 1) as Step);
    }
  }

  function previousStep() {
    if (step > 1) {
      setStep((current) => (current - 1) as Step);
    }
  }

  function resetBooking() {
    setBooking({
      clinicId: "",
      doctorId: "",
      slotId: "",
      patient: {
        name: "",
        phone: "",
        dateOfBirth: "",
      },
    });

    setStep(1);
  }

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-2">
          <Stethoscope className="h-5 w-5" />
          <span className="font-semibold">ClinicCare</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Book an appointment
        </h1>

        <p className="mt-2 text-muted-foreground">
          Choose your clinic, doctor, and preferred appointment time.
        </p>
      </div>

      {/* Stepper */}
      <Card className="mb-6">
        <CardContent className="p-4 sm:p-6">
          <Progress value={progress} className="mb-6" />

          <div className="grid grid-cols-5 gap-2">
            {stepLabels.map((label, index) => {
              const stepNumber = index + 1;
              const active = stepNumber === step;
              const completed = stepNumber < step;

              return (
                <div
                  key={label}
                  className="flex flex-col items-center gap-2"
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border text-sm font-medium",
                      active &&
                        "border-primary bg-primary text-primary-foreground",
                      completed &&
                        "border-primary bg-primary text-primary-foreground",
                      !active &&
                        !completed &&
                        "text-muted-foreground",
                    )}
                  >
                    {completed ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      stepNumber
                    )}
                  </div>

                  <span
                    className={cn(
                      "hidden text-xs sm:block",
                      active && "font-medium text-foreground",
                      !active && "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      <Card>
        {step === 1 && (
          <ClinicStep
            value={booking.clinicId}
            onChange={(clinicId) =>
              setBooking((current) => ({
                ...current,
                clinicId,
              }))
            }
          />
        )}

        {step === 2 && (
          <DoctorStep
            value={booking.doctorId}
            onChange={(doctorId) =>
              setBooking((current) => ({
                ...current,
                doctorId,
              }))
            }
          />
        )}

        {step === 3 && (
          <ScheduleStep
            value={booking.slotId}
            onChange={(slotId) =>
              setBooking((current) => ({
                ...current,
                slotId,
              }))
            }
          />
        )}

        {step === 4 && (
          <PatientStep
            patient={booking.patient}
            onChange={(patient) =>
              setBooking((current) => ({
                ...current,
                patient,
              }))
            }
          />
        )}

        {step === 5 && (
          <ConfirmationStep
            clinic={selectedClinic}
            doctor={selectedDoctor}
            slot={selectedSlot}
            patient={booking.patient}
            onConfirm={() => {
              console.log("Booking payload:", booking);

              // Later:
              // await fetch("/api/bookings", {
              //   method: "POST",
              //   body: JSON.stringify({
              //     slotId: booking.slotId,
              //     patient: booking.patient,
              //   }),
              // });
            }}
            onReset={resetBooking}
          />
        )}

        {/* Navigation */}
        {step < 5 && (
          <>
            <Separator />

            <div className="flex items-center justify-between p-6">
              <Button
                variant="ghost"
                onClick={previousStep}
                disabled={step === 1}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>

              <Button onClick={nextStep} disabled={!canContinue}>
                Continue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}