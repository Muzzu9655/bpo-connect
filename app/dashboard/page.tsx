import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/dashboard/DashboardShell";
import CandidateOverview from "@/components/dashboard/CandidateOverview";
import EmployerOverview from "@/components/dashboard/EmployerOverview";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function DashboardContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // The database only lets this user read their own profile
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "role, full_name, phone, city, experience_level, preferred_process, resume_path"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <div className="container section">
        <h1>We could not load your account</h1>
        <p>Please refresh the page or try again in a few minutes.</p>
      </div>
    );
  }

  // Admins have their own overview
  if (profile.role === "admin") {
    redirect("/admin");
  }

  const firstName = (profile.full_name ?? "").trim().split(" ")[0] || "there";

  if (profile.role === "employer") {
    return (
      <DashboardShell role="employer">
        <EmployerOverview userId={user.id} firstName={firstName} />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell role="candidate">
      <CandidateOverview
        userId={user.id}
        firstName={firstName}
        profile={profile}
      />
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="container section">
          <p>Loading your dashboard...</p>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}