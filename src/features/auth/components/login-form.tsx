"use client";
import { errorLabel, wording } from "@/i18n/labels";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocale } from "@/i18n/locale-context";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(
          wording(
            locale,
            "ఇమెయిల్, పాస్‌వర్డ్ తనిఖీ చేయండి. ఖాతా సక్రియంగా ఉందో నిర్వాహకుడిని అడగండి.",
            "Check your email and password. Ask the administrator whether your account is active.",
          ),
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(errorLabel("SERVICE_UNAVAILABLE", locale));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{t("login.title")}</CardTitle>
        <CardDescription>{t("login.subtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!supabaseConfigured ? (
          <Alert>
            <AlertCircle />
            <AlertTitle>{t("login.notConfiguredTitle")}</AlertTitle>
            <AlertDescription>{t("login.notConfiguredBody")}</AlertDescription>
          </Alert>
        ) : null}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">{t("login.email")}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              disabled={!supabaseConfigured || isSubmitting}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">{t("login.password")}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={!supabaseConfigured || isSubmitting}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" disabled={!supabaseConfigured || isSubmitting} className="w-full">
            {isSubmitting ? t("login.submitting") : t("login.submit")}
          </Button>
        </form>

        <p className="text-muted-foreground text-center text-xs">{t("login.prototypeNotice")}</p>
      </CardContent>
    </Card>
  );
}
