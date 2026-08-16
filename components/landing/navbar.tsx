import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="text-xl font-bold tracking-tight">
          ClinicCare
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="#services"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Services
          </Link>

          <Link
            href="#doctors"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Doctors
          </Link>

          <Link
            href="#about"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            About
          </Link>
        </nav>

        <Button asChild>
          <Link href="/book">Book Appointment</Link>
        </Button>
      </div>
    </header>
  );
}