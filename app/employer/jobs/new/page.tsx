import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import JobForm from "@/components/forms/JobForm";

export const metadata: Metadata = {
  title: "Post a Job",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function NewJobContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // Only employers can post jobs
  if (profile?.role !== "employer") {
    redirect("/dashboard");
  }

  // A job must belong to a company, so the company profile comes first
  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!company) {
    redirect("/employer/company");
  }

  return <JobForm companyId={company.id} />;
}

export default function NewJobPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <NewJobContent />
        </Suspense>
      </div>
    </main>
  );
}