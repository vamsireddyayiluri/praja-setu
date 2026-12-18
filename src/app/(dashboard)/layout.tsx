import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth/guards";

export default async function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <AppShell fullName={user.fullName} roles={user.roles}>
      {children}
    </AppShell>
  );
}
