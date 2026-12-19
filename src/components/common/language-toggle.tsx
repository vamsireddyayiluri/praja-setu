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
      className="border-border inline-flex items-center rounded-md border p-0.5"
    >
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-pressed={locale === "te"}
        onClick={() => setLocale("te")}
        className={cn("min-h-11 px-3 text-sm", locale === "te" && "bg-secondary font-semibold")}
      >
        తెలుగు
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
        className={cn("min-h-11 px-3 text-sm", locale === "en" && "bg-secondary font-semibold")}
      >
        EN
      </Button>
    </div>
  );
}
