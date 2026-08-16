import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { doctors } from "./booking-flow";

export default function DoctorStep({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <CardHeader>
        <CardTitle>Choose a doctor</CardTitle>
        <p className="text-sm text-muted-foreground">
          Select the doctor you would like to see.
        </p>
      </CardHeader>

      <CardContent>
        <RadioGroup
          value={value}
          onValueChange={onChange}
          className="gap-4"
        >
          {doctors.map((doctor) => (
            <label
              key={doctor.id}
              htmlFor={doctor.id}
              className={cn(
                "flex cursor-pointer items-center gap-4 rounded-xl border p-4",
                value === doctor.id &&
                  "border-primary bg-primary/5",
              )}
            >
              <RadioGroupItem value={doctor.id} id={doctor.id} />

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                {doctor.name
                  .replace("dr.", "")
                  .trim()
                  .split(" ")
                  .map((name) => name[0])
                  .join("")
                  .slice(0, 2)}
              </div>

              <div className="flex-1">
                <p className="font-medium">{doctor.name}</p>

                <p className="text-sm text-muted-foreground">
                  {doctor.specialty}
                </p>

                <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                  <span>★ {doctor.rating}</span>
                  <span>{doctor.experience}</span>
                </div>
              </div>
            </label>
          ))}
        </RadioGroup>
      </CardContent>
    </>
  );
}