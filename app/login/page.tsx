import { Suspense } from "react";
import type { Metadata } from "next";
import LoginForm from "@/components/forms/LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description: "Log in to your BPO Connect account.",
};

export default function LoginPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        {/* Suspense is required because the form reads the web address */}
        <Suspense fallback={<p>Loading...</p>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}