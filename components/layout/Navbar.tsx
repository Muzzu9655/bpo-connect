"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./Navbar.module.css";

// The links shown in the menu. To add a page later, add one line here.
const navLinks = [
  { href: "/", label: "Home" },
  { href: "/jobs", label: "Find Jobs" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#about", label: "About" },
  { href: "/signup?role=employer", label: "For Employers" },
];

export default function Navbar() {
  const router = useRouter();

  // Remembers whether the mobile menu is open (true) or closed (false)
  const [menuOpen, setMenuOpen] = useState(false);

  // Remembers whether someone is logged in. This only changes what the
  // buttons look like. Real protection happens on the server.
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    // Supabase tells us right away, and again whenever someone logs in or out
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(Boolean(session));
    });

    return () => data.subscription.unsubscribe();
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    closeMenu();
    try {
      await createClient().auth.signOut();
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        {/* Logo */}
        <Link href="/" className={styles.logo} onClick={closeMenu}>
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
          {navLinks.map((link) => (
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