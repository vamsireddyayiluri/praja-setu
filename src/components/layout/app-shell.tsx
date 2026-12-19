"use client";

import { useState } from "react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { TopBar } from "@/components/layout/top-bar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLocale } from "@/i18n/locale-context";
import type { AppRole } from "@/types/database";
import { ROLE_LABELS } from "@/config/roles";

export function AppShell({
  fullName,
  roles,
  children,
}: {
  fullName: string;
  roles: AppRole[];
  children: React.ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { t, locale } = useLocale();

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-14 items-center px-4 text-lg font-semibold">{t("app.name")}</div>
        <SidebarNav roles={roles} />
        <div className="mt-auto border-t border-sidebar-border p-4 text-sm"><p className="font-medium">{fullName}</p><p className="mt-1 text-xs text-sidebar-foreground/75">{roles.map((role) => ROLE_LABELS[role][locale]).join(" · ")}</p></div>
      </aside>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader>
            <SheetTitle className="text-sidebar-foreground">{t("app.name")}</SheetTitle>
          </SheetHeader>
          <SidebarNav roles={roles} onNavigate={() => setMobileNavOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar fullName={fullName} onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 bg-background p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
