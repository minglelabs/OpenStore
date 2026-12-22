import Link from "next/link";

import { BottomNav, DesktopNav } from "@/components/store/bottom-nav";
import { Badge } from "@/components/ui/badge";
import { demoEnabled } from "@/lib/demo";

const headerLinks = [
  { href: "/developer-console", label: "For developers" },
  { href: "/ops-console", label: "For operators" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen pb-28 lg:pb-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[32rem] bg-[radial-gradient(circle_at_top,_rgba(95,177,255,0.28),_transparent_55%),radial-gradient(circle_at_20%_20%,_rgba(255,162,115,0.22),_transparent_35%)]" />
      <div className="relative mx-auto flex w-full max-w-[96rem] gap-6 px-4 pb-12 pt-5 sm:px-6 xl:px-8">
        <DesktopNav demo={demoEnabled} />
        <div className="min-w-0 flex-1">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[30px] border border-white/45 bg-white/70 px-5 py-4 shadow-[0_16px_40px_rgba(17,28,55,0.08)] backdrop-blur md:px-6">
            <div>
              <Link
                href="/apps"
                className="text-2xl font-semibold tracking-[-0.05em] text-[var(--ink-strong)] md:text-3xl"
              >
                OpenStore
              </Link>
              <p className="mt-1 text-sm leading-6 text-[var(--ink-soft)]">
                An open app store that publishes every review and removal.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {demoEnabled ? <Badge>Demo data on</Badge> : null}
              {headerLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full bg-white/75 px-4 py-2 text-sm font-medium text-[var(--ink-strong)] shadow-[inset_0_0_0_1px_rgba(19,38,65,0.08)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </header>
          <main className="space-y-8">{children}</main>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
