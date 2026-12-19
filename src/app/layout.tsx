import type { Metadata } from "next";
import localFont from "next/font/local";
import { LocaleProvider } from "@/i18n/locale-context";
import { getServerLocale } from "@/i18n/get-server-locale";
import "./globals.css";

const notoSansTelugu = localFont({
  src: "./fonts/NotoSansTelugu.ttf",
  variable: "--font-noto-sans-telugu",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PrajaSetu — ప్రజాసేతు",
  description:
    "Telugu-first prototype workspace for Mandal Prajavani grievance field action and monitoring.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} className={`${notoSansTelugu.variable} h-full antialiased`}>
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
