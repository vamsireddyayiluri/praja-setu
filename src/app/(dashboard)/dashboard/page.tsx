import { AlertCircle, ClipboardList } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";
import { isSupabaseConfigured } from "@/config/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/guards";

export default async function DashboardPage() {
  const user = await requireUser();
  const locale = await getServerLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  let grievanceCount: number | null = null;
  let loadError = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { count, error } = await supabase
        .from("grievances")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      grievanceCount = count ?? 0;
    } catch {
      loadError = true;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("dashboard.title")}</h1>
        <p className="text-muted-foreground">
          {t("dashboard.welcome")}, {user.fullName}
        </p>
      </div>

      {!isSupabaseConfigured() ? (
        <Alert>
          <AlertCircle />
          <AlertTitle>{t("dashboard.notConfigured")}</AlertTitle>
        </Alert>
      ) : loadError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>{t("dashboard.error")}</AlertTitle>
        </Alert>
      ) : grievanceCount === 0 ? (
        <Alert>
          <ClipboardList />
          <AlertTitle>{t("dashboard.empty")}</AlertTitle>
        </Alert>
      ) : (
        <Card className="max-w-xs">
          <CardHeader>
            <CardDescription>{t("grievances.title")}</CardDescription>
            <CardTitle className="text-3xl">{grievanceCount}</CardTitle>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
