import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CompanyForm, {
  type VerificationStatus,
} from "@/components/forms/CompanyForm";
import styles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Company Profile",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function CompanyContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in? Send them to the login page.
  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.card} ${styles.successBox}`}>
          <h1>We could not load your account</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  // This page is for employers. Everyone else goes back to the dashboard.
  if (profile.role !== "employer") {
    redirect("/dashboard");
  }

  // Read this employer's own company (the database only allows their own).
  const { data: company } = await supabase
    .from("companies")
    .select(
      "name, location, website, description, hr_name, hr_email, hr_phone, verification_status, rejection_reason"
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  return (
    <CompanyForm
      exists={Boolean(company)}
      status={(company?.verification_status as VerificationStatus) ?? null}
      rejectionReason={company?.rejection_reason ?? ""}
      initial={{
        name: company?.name ?? "",
        location: company?.location ?? "",
        website: company?.website ?? "",
        description: company?.description ?? "",
        // For a new company, start from the employer's own name and email.
        hrName: company?.hr_name ?? profile.full_name ?? "",
        hrEmail: company?.hr_email ?? profile.email ?? user.email ?? "",
        hrPhone: company?.hr_phone ?? "",
      }}
    />
  );
}

export default function EmployerCompanyPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <CompanyContent />
        </Suspense>
      </div>
    </main>
  );
}