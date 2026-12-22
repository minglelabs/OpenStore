"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  LayoutGrid,
  LibraryBig,
  ScrollText,
  Search,
  ShieldCheck,
  Trophy,
  UserRound,
  Newspaper,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

const publicItems: NavItem[] = [
  { href: "/apps", label: "Apps", icon: LayoutGrid },
  { href: "/transparency", label: "Transparency", icon: ShieldCheck },
  { href: "/transparency/rules", label: "Rules", icon: ScrollText },
];

const demoItems: NavItem[] = [
  { href: "/today", label: "Today", icon: Newspaper },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/charts", label: "Charts", icon: Trophy },
  { href: "/search", label: "Search", icon: Search },
  { href: "/library", label: "Library", icon: LibraryBig },
  { href: "/account", label: "Account", icon: UserRound },
];

function isItemActive(pathname: string, href: string) {
  if (href === "/transparency" && pathname.startsWith("/transparency/rules")) return false;
  return pathname === href || (href !== "/today" && pathname.startsWith(href));
}

export function DesktopNav({ demo }: { demo: boolean }) {
  const pathname = usePathname();
  const items = demo ? [...publicItems, ...demoItems] : publicItems;

  return (
    <aside className="sticky top-5 hidden w-72 shrink-0 self-start lg:flex lg:flex-col lg:gap-4">
      <div className="rounded-[34px] border border-white/45 bg-white/78 p-5 shadow-[0_16px_40px_rgba(17,28,55,0.08)] backdrop-blur">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--ink-soft)]">
          Browse
        </p>
        <nav className="mt-4 space-y-2">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-[24px] px-4 py-3 text-sm font-medium text-[var(--ink-soft)] transition hover:bg-white hover:text-[var(--ink-strong)]",
                  active &&
                    "bg-[var(--ink-strong)] text-white shadow-[0_14px_30px_rgba(17,28,55,0.18)]",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(100%-1.5rem,56rem)] rounded-[30px] border border-white/55 bg-[rgba(255,255,255,0.86)] p-2 shadow-[0_22px_50px_rgba(17,28,55,0.18)] backdrop-blur lg:hidden">
      <ul className="grid grid-cols-3 gap-1">
        {publicItems.map((item) => {
          const active = isItemActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-[22px] px-2 py-3 text-[11px] font-medium text-[var(--ink-soft)] transition",
                  active && "bg-[var(--ink-strong)] text-white",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
