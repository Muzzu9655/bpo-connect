import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Used at the top of every admin page. It sends anyone who is not a
// logged-in admin somewhere else. This file runs on the server only.
//
// This check only decides what the page shows. The real protection is in
// the database: the admin functions refuse everyone who is not an admin.
export async function requireAdmin() {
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

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  return { supabase, user };
}