import { MapPin, Phone } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { Clinic } from "@/app/book/page";


export default function ClinicStep({
  clinics,
  value,
  onChange,
}: {
  clinics: Clinic[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <CardHeader>
        <CardTitle>Choose a clinic</CardTitle>
        <p className="text-sm text-muted-foreground">
          Select the clinic where you want to have your appointment.
        </p>
      </CardHeader>

      <CardContent>
        <RadioGroup
          value={value}
          onValueChange={onChange}
          className="gap-4"
        >
          {clinics.map((clinic) => (
            <label
              key={clinic.id}
              htmlFor={clinic.id}
              className={cn(
                "flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition-colors",
                value === clinic.id &&
                  "border-primary bg-primary/5",
              )}
            >
              <RadioGroupItem
                value={clinic.id}
                id={clinic.id}
                className="mt-1"
              />

              <div className="flex-1">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{clinic.name}</p>

                    <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {clinic.address}
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      {clinic.phone ? clinic.phone : "No phone number available"}
                    </div>
                  </div>
                </div>
              </div>
            </label>
          ))}
        </RadioGroup>
      </CardContent>
    </>
  );
}