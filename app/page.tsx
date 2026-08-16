import { Navbar } from "@/components/clinic/navbar";
import { Hero } from "@/components/clinic/hero";
import { Services } from "@/components/clinic/services";
import { Doctors } from "@/components/clinic/doctors";
import { CTA } from "@/components/clinic/cta";
import { Footer } from "@/components/clinic/footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <Services />
        <Doctors />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}