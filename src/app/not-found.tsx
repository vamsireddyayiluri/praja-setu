import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getServerLocale } from "@/i18n/get-server-locale";
import { translate } from "@/i18n/translations";

export default async function GlobalNotFound() {
  const locale = await getServerLocale();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-3xl font-semibold">404</h1>
      <p className="text-muted-foreground">
        {locale === "te" ? "ఈ పేజీ కనుగొనబడలేదు." : "This page could not be found."}
      </p>
      <Button render={<Link href="/" />}>{translate(locale, "common.back")}</Button>
    </div>
  );
}
