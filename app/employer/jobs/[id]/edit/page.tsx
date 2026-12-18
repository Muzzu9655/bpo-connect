import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { splitLocation } from "@/lib/cities";
import JobForm from "@/components/forms/JobForm";
import formStyles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Edit Job",
  robots: { index: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Runs on the server for every visit, because it depends on who is logged in.
async function EditJobContent({ params }: { params: Promise<{ id: string }> }) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const { id } = await params;

  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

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

  // Only employers can edit jobs
  if (profile?.role !== "employer") {
    redirect("/dashboard");
  }

  // The database returns this job only if it belongs to the employer's own
  // company. Anyone else's job comes back empty, so it is "not found".
  const { data: job, error } = await supabase
    .from("jobs")
    .select(
      "id, company_id, title, description, process_type, market_type, city, location, experience_required, openings, salary_min, salary_max, salary_note, status, rejection_reason"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <div className={formStyles.wrap}>
        <div className={`${formStyles.card} ${formStyles.successBox}`}>
          <h1>We could not load this job</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  if (!job) {
    notFound();
  }

  return (
    <JobForm
      companyId={job.company_id}
      jobId={job.id}
      currentStatus={job.status}
      rejectionReason={job.rejection_reason ?? ""}
      initial={{
        title: job.title,
        description: job.description,
        processType: job.process_type,
        marketType: job.market_type,
        city: job.city,
        area: splitLocation(job.city, job.location),
        experience: job.experience_required,
        openings: String(job.openings),
        salaryMin: String(job.salary_min),
        salaryMax: String(job.salary_max),
        salaryNote: job.salary_note ?? "",
      }}
    />
  );
}

export default function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <EditJobContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}