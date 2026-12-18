import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, type Locale } from "@/i18n/translations";

/** Reads the officer's saved language preference on the server, defaulting to Telugu. */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return value === "en" ? "en" : DEFAULT_LOCALE;
}
