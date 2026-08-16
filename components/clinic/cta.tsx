import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CTA() {
  return (
    <section id="about" className="px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl bg-muted px-6 py-16 text-center sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight">
            Ready to see a doctor?
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Find an available appointment and book your visit online.
          </p>

          <Button size="lg" className="mt-8" asChild>
            <Link href="/book">Book an Appointment</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}