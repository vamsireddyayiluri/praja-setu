"use client";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/i18n/locale-context";
import { cn } from "@/lib/utils";

export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className="inline-flex items-center rounded-md border border-border p-0.5"
    >
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-pressed={locale === "te"}
        onClick={() => setLocale("te")}
        className={cn("h-7 px-2 text-xs", locale === "te" && "bg-secondary font-semibold")}
      >
        తెలుగు
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
        className={cn("h-7 px-2 text-xs", locale === "en" && "bg-secondary font-semibold")}
      >
        EN
      </Button>
    </div>
  );
}
