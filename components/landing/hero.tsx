import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, Check, Clock, ShieldCheck, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Hero() {
  return (
    <section className="overflow-hidden border-b bg-[#f7faf9]">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-[1.04fr_.96fr] lg:py-24">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="mb-7 border border-primary/10 bg-primary/10 px-3 py-1 text-primary">
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Care that works around you
          </Badge>

          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.55rem] lg:leading-[1.08]">
            Thoughtful care, on your time.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            Find a trusted doctor, select a convenient time, and book your visit in minutes. Clear, personal healthcare starts here.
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

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-border pt-7">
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

        <div className="relative mx-auto w-full max-w-[34rem] lg:mx-0 lg:justify-self-end">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-muted shadow-xl shadow-primary/10">
            <Image
              src="https://images.unsplash.com/photo-1659989693492-242b1bd65784?q=80&w=1287&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
              alt="Doctor consulting with a patient"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 34rem"
              className="object-cover"
            />
          </div>

          <div className="absolute -bottom-5 left-5 right-5 border border-border bg-background p-4 shadow-lg sm:left-7 sm:right-auto sm:w-72">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-primary/10 text-primary">
                <CalendarDays className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">Next available visit</p>
                <p className="mt-0.5 text-sm text-muted-foreground">Today, 09:30 AM</p>
              </div>
            </div>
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
      <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <span className="text-xs font-semibold leading-4">{title}</span>
    </div>
  );
}