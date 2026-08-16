import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Hero() {
  return (
    <section className="overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <Badge variant="secondary" className="mb-6">
            Trusted healthcare for your family
          </Badge>

          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Healthcare that fits your schedule.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            Book an appointment with trusted doctors at ClinicCare.
            Choose your doctor, find an available time, and book online
            in just a few steps.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/book">
                Book Appointment
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>

            <Button size="lg" variant="outline" asChild>
              <Link href="#doctors">Meet Our Doctors</Link>
            </Button>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
            <Feature
              icon={Stethoscope}
              title="Expert Doctors"
            />

            <Feature
              icon={Clock}
              title="Easy Booking"
            />

            <Feature
              icon={ShieldCheck}
              title="Trusted Care"
            />
          </div>
        </div>

        <div className="relative">
          <div className="aspect-square rounded-3xl bg-muted" />

          <div className="absolute bottom-6 left-6 rounded-xl border bg-background p-4 shadow-lg">
            <p className="text-sm font-medium">
              Next available appointment
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Today · 09:30
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Feature({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="rounded-lg bg-muted p-2">
        <Icon className="h-4 w-4" />
      </div>

      <span className="text-xs font-medium">{title}</span>
    </div>
  );
}