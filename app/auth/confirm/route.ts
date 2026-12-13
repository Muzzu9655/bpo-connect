import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Runs when a user clicks the verification link in their email.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  let verified = false;

  if (tokenHash && type) {
    // The link from our email template (works on any device)
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    verified = !error;
  } else if (code) {
    // Fallback for the default Supabase link style
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  }

  return NextResponse.redirect(
    `${origin}${verified ? "/auth/verified" : "/auth/verification-failed"}`
  );
}