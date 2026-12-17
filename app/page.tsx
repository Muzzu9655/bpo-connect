import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import RoleChooser from "@/components/home/RoleChooser";
import HowItWorks from "@/components/home/HowItWorks";
import AboutSection from "@/components/home/AboutSection";

// A person who is already logged in goes straight to their home page.
async function RedirectIfLoggedIn() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/home");
  }

  return null;
}

export default function LandingPage() {
  return (
    <main>
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>
      <RoleChooser />
      <HowItWorks />
      <AboutSection />
    </main>
  );
}