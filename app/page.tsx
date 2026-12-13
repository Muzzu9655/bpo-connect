import Hero from "@/components/home/Hero";
import HowItWorks from "@/components/home/HowItWorks";
import AboutSection from "@/components/home/AboutSection";
import CtaSection from "@/components/home/CtaSection";

export default function Home() {
  return (
    <main>
      <Hero />
      <HowItWorks />
      <AboutSection />
      <CtaSection />
    </main>
  );
}