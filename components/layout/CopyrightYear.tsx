"use client";

import { useSyncExternalStore } from "react";

// Nothing to listen to: the year only changes once a year
function subscribe() {
  return () => {};
}

// Runs in the visitor's browser and returns the real current year
function getBrowserYear() {
  return new Date().getFullYear();
}

// Used while the page is being pre-built on the server
function getServerYear() {
  return 2026;
}

export default function CopyrightYear() {
  const year = useSyncExternalStore(subscribe, getBrowserYear, getServerYear);
  return <>{year}</>;
}