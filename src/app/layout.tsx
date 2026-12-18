import type { Metadata } from "next";
import { Noto_Sans_Telugu } from "next/font/google";
import { LocaleProvider } from "@/i18n/locale-context";
import { getServerLocale } from "@/i18n/get-server-locale";
import "./globals.css";

const notoSansTelugu = Noto_Sans_Telugu({
  variable: "--font-noto-sans-telugu",
  subsets: ["telugu", "latin"],
  weight: "variable",
});

export const metadata: Metadata = {
  title: "PrajaSetu — ప్రజాసేతు",
  description:
    "Telugu-first prototype workspace for Mandal Prajavani grievance field action and monitoring.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();

  return (
    <html
      lang={locale}
      className={`${notoSansTelugu.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
