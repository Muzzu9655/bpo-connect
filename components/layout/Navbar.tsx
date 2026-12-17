"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import styles from "./Navbar.module.css";

type Role = "candidate" | "employer" | "admin";
type NavItem = { href: string; label: string };

// Menu for visitors who are not logged in
const loggedOutLinks: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/jobs", label: "Find Jobs" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#about", label: "About" },
];

// Menu for each kind of logged-in account
const loggedInLinks: Record<Role, NavItem[]> = {
  candidate: [
    { href: "/home", label: "Home" },
    { href: "/jobs", label: "Find Jobs" },
    { href: "/candidate/applications", label: "My Applications" },
  ],
  employer: [
    { href: "/home", label: "Home" },
    { href: "/employer/jobs", label: "My Jobs" },
    { href: "/employer/jobs/new", label: "Post a Job" },
  ],
  admin: [
    { href: "/home", label: "Home" },
    { href: "/admin/companies", label: "Employers" },
    { href: "/admin/jobs", label: "Jobs" },
    { href: "/admin/reports", label: "Reports" },
  ],
};

// Shown for a moment while we find out what kind of account this is
const loadingLinks: NavItem[] = [
  { href: "/home", label: "Home" },
  { href: "/jobs", label: "Find Jobs" },
];

function isRole(value: unknown): value is Role {
  return value === "candidate" || value === "employer" || value === "admin";
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);

  // Supabase tells us who is logged in, and again when someone logs in or out.
  // This only changes what the menu looks like. Real protection happens on
  // the server and in the database.
  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Once we know who is logged in, find out their account type
  useEffect(() => {
    if (!userId) return;
    const id = userId;
    let cancelled = false;

    async function loadRole() {
      const { data } = await createClient()
        .from("profiles")
        .select("role")
        .eq("id", id)
        .maybeSingle();
      if (!cancelled) setRole(isRole(data?.role) ? data.role : null);
    }

    loadRole();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const loggedIn = userId !== null;
  const activeRole = loggedIn ? role : null;
  const links = !loggedIn
    ? loggedOutLinks
    : activeRole
      ? loggedInLinks[activeRole]
      : loadingLinks;

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    closeMenu();
    try {
      await createClient().auth.signOut();
    } finally {
      // A full page load makes sure nothing from the old login is left over
      window.location.assign("/");
    }
  }

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        {/* Logo */}
        <Link
          href={loggedIn ? "/home" : "/"}
          className={styles.logo}
          onClick={closeMenu}
        >
          <span className={styles.logoMark}>B</span>
          <span className={styles.logoText}>
            BPO<span className={styles.logoAccent}>Connect</span>
          </span>
        </Link>

        {/* Page links: a row on desktop, a dropdown on mobile */}
        <nav
          id="main-menu"
          aria-label="Main navigation"
          className={`${styles.links} ${menuOpen ? styles.linksOpen : ""}`}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={styles.link}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Account buttons and the mobile menu button */}
        <div className={styles.actions}>
          {loggedIn ? (
            <>
              <Link
                href="/dashboard"
                className={styles.signupBtn}
                onClick={closeMenu}
              >
                Dashboard
              </Link>
              <button
                type="button"
                className={styles.loginBtn}
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={styles.loginBtn}
                onClick={closeMenu}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className={styles.signupBtn}
                onClick={closeMenu}
              >
                Sign Up
              </Link>
            </>
          )}

          <button
            type="button"
            className={styles.menuButton}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}