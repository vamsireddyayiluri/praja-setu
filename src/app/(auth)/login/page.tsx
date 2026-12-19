import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { LanguageToggle } from "@/components/common/language-toggle";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/config/env";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user?.isActive) {
    redirect("/dashboard");
  }

  return (
    <div className="bg-muted/40 flex min-h-screen flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="sr-only">PrajaSetu — ప్రజాసేతు</h1>
      <div className="flex w-full max-w-sm justify-end">
        <LanguageToggle />
      </div>
      <LoginForm supabaseConfigured={isSupabaseConfigured()} />
    </div>
  );
}
