import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import ProfileForm from "@/components/forms/ProfileForm";
import ResumeUpload from "@/components/forms/ResumeUpload";
import styles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "My Profile",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function ProfileContent() {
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

  // Read this user's own profile row (the database only allows their own).
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "role, email, full_name, phone, city, experience_level, preferred_process, resume_path"
    )
    .eq("id", user.id)
    .single();

  if (!profile) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.card} ${styles.successBox}`}>
          <h1>We could not load your profile</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  // This page is for job seekers. Everyone else goes back to the dashboard.
  if (profile.role !== "candidate") {
    redirect("/dashboard");
  }

  return (
    <>
      <ProfileForm
        email={profile.email ?? user.email ?? ""}
        initial={{
          fullName: profile.full_name ?? "",
          phone: profile.phone ?? "",
          city: profile.city ?? "",
          experienceLevel: profile.experience_level ?? "",
          preferredProcess: profile.preferred_process ?? "",
        }}
      />
      <ResumeUpload userId={user.id} hasResume={Boolean(profile.resume_path)} />
    </>
  );
}

export default function CandidateProfilePage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}