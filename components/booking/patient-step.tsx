import { CardHeader } from "../ui/card";
import { CardContent } from "../ui/card";
import { CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { BookingState } from "./booking-flow";

export default function PatientStep({
  patient,
  onChange,
}: {
  patient: BookingState["patient"];
  onChange: (patient: BookingState["patient"]) => void;
}) {
  return (
    <>
      <CardHeader>
        <CardTitle>Patient information</CardTitle>
        <p className="text-sm text-muted-foreground">
          Enter the patient details for this appointment.
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            placeholder="Enter patient's full name"
            value={patient.name}
            onChange={(event) =>
              onChange({
                ...patient,
                name: event.target.value,
              })
            }
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+62 812 3456 7890"
            value={patient.phone}
            onChange={(event) =>
              onChange({
                ...patient,
                phone: event.target.value,
              })
            }
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="dob">
            Date of birth
            <span className="ml-2 text-muted-foreground">
              (optional)
            </span>
          </Label>

          <Input
            id="dob"
            type="date"
            value={patient.dateOfBirth}
            onChange={(event) =>
              onChange({
                ...patient,
                dateOfBirth: event.target.value,
              })
            }
          />
        </div>
      </CardContent>
    </>
  );
}