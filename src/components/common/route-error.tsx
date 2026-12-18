"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/i18n/locale-context";

/**
 * Shared Next.js route-segment error boundary UI. Next.js requires the
 * `error.tsx` file in each segment to itself be a Client Component, so each
 * segment's error.tsx re-exports this component rather than duplicating it.
 */
export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLocale();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4">
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>{error.message || "Something went wrong."}</AlertTitle>
        <AlertDescription>
          {error.digest ? `Reference: ${error.digest}` : null}
        </AlertDescription>
      </Alert>
      <Button onClick={() => reset()} className="w-fit">
        {t("common.retry")}
      </Button>
    </div>
  );
}
