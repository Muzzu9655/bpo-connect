import { Suspense } from "react";
import type { Metadata } from "next";
import SignupForm from "@/components/forms/SignupForm";

export const metadata: Metadata = {
  title: "Sign Up",
  description:
    "Create a free BPO Connect account to find BPO jobs in Bengaluru, or register as an employer to hire.",
};

export default function SignupPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        {/* Suspense is required because the form reads the web address */}
        <Suspense fallback={<p>Loading...</p>}>
          <SignupForm />
        </Suspense>
      </div>
    </main>
  );
}