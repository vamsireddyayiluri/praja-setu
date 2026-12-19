"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FileText, LayoutDashboard } from "lucide-react";
import { useLocale } from "@/i18n/locale-context";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/i18n/translations";
import type { AppRole } from "@/types/database";

const NAV_ITEMS: {
  href: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboard;
  /** Visible to everyone when omitted. */
  roles?: AppRole[];
}[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/grievances", labelKey: "nav.grievances", icon: FileText, roles: ["mpdo", "departmental_gro", "reviewer"] },
  {
    href: "/field-enquiries",
    labelKey: "nav.fieldEnquiries",
    icon: ClipboardList,
    roles: ["panchayat_secretary", "departmental_gro", "mpdo"],
  },
];

export function SidebarNav({ roles, onNavigate }: { roles: AppRole[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useLocale();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.some((role) => roles.includes(role)),
  ).sort((a, b) => roles.length === 1 && roles[0] === "panchayat_secretary" ? (a.href === "/field-enquiries" ? -1 : b.href === "/field-enquiries" ? 1 : 0) : 0);

  return (
    <nav className="flex flex-col gap-1 px-2">
      {visibleItems.map(({ href, labelKey, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isActive && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {t(labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
