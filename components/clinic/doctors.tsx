import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const doctors = [
  {
    name: "dr. Budi Santoso",
    specialty: "General Practitioner",
    experience: "8 years experience",
    rating: "4.9",
  },
  {
    name: "dr. Sarah Wijaya",
    specialty: "Pediatrician",
    experience: "10 years experience",
    rating: "4.9",
  },
  {
    name: "drg. Andi Pratama",
    specialty: "Dentist",
    experience: "7 years experience",
    rating: "4.8",
  },
];

export function Doctors() {
  return (
    <section id="doctors">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-primary">
              OUR DOCTORS
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Meet our medical team.
            </h2>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {doctors.map((doctor) => (
            <Card key={doctor.name}>
              <CardContent className="p-6">
                <Avatar className="h-20 w-20">
                  <AvatarFallback className="text-lg">
                    {doctor.name
                      .split(" ")
                      .slice(1)
                      .map((name) => name[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>

                <h3 className="mt-5 font-semibold">
                  {doctor.name}
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {doctor.specialty}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <Badge variant="secondary">
                    ★ {doctor.rating}
                  </Badge>

                  <span className="text-xs text-muted-foreground">
                    {doctor.experience}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}