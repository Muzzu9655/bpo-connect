import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Creates the connection to Supabase for code that runs on the server.
// It reads and writes the login cookies so users stay logged in.
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase settings are missing. Check your .env.local file and restart the site."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Safe to ignore when called from a page that cannot set cookies.
        }
      },
    },
  });
}