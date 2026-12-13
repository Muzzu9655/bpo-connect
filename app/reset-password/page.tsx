import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import ResetPasswordForm from "@/components/forms/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function ResetContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // No valid reset session? Send them to request a new link.
  if (!user) {
    redirect("/forgot-password?expired=1");
  }

  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <ResetContent />
        </Suspense>
      </div>
    </main>
  );
}