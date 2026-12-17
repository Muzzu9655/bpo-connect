import DashboardShell from "@/components/dashboard/DashboardShell";

export default function CandidateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <DashboardShell role="candidate">{children}</DashboardShell>;
}