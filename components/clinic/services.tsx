import {
  Baby,
  HeartPulse,
  Microscope,
  Smile,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const services = [
  {
    title: "General Medicine",
    description: "General health consultation and treatment.",
    icon: HeartPulse,
  },
  {
    title: "Dental Care",
    description: "Professional dental examination and treatment.",
    icon: Smile,
  },
  {
    title: "Pediatric Care",
    description: "Healthcare services for children and families.",
    icon: Baby,
  },
  {
    title: "Laboratory",
    description: "Convenient laboratory testing services.",
    icon: Microscope,
  },
];

export function Services() {
  return (
    <section id="services" className="border-y bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-primary">
            OUR SERVICES
          </p>

          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Care for every stage of life.
          </h2>

          <p className="mt-4 text-muted-foreground">
            Access essential healthcare services from experienced
            medical professionals.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <Card key={service.title}>
                <CardContent className="p-6">
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <Icon className="h-5 w-5" />
                  </div>

                  <h3 className="font-semibold">
                    {service.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {service.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}