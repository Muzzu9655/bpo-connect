import { Suspense } from "react";
import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/forms/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your BPO Connect password.",
};

export default function ForgotPasswordPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        {/* Suspense is required because the form reads the web address */}
        <Suspense fallback={<p>Loading...</p>}>
          <ForgotPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}