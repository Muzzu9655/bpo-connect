import DashboardShell from "@/components/dashboard/DashboardShell";

export default function EmployerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <DashboardShell role="employer">{children}</DashboardShell>;
}