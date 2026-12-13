"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      const { error: signOutError } = await createClient().auth.signOut();

      if (signOutError) {
        setError("We could not log you out. Please try again.");
        setLoading(false);
        return;
      }

      // A full page load makes sure nothing from the old login is left over
      window.location.assign("/");
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? "Logging out..." : "Log out"}
      </button>

      {error && (
        <p
          role="alert"
          style={{
            marginTop: "1rem",
            marginBottom: 0,
            color: "var(--danger)",
            fontWeight: 600,
          }}
        >
          {error}
        </p>
      )}
    </div>
  );
}