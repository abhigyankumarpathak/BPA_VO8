"use client";

import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/SiteHeader";
import { api } from "@/convex/_generated/api";

const LINKS = [
  { href: "/feed", label: "For You" },
  { href: "/swipe", label: "Refine taste" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/alerts", label: "Alerts" },
  { href: "/premium", label: "Premium" },
  { href: "/settings", label: "Settings" },
];

// Header for signed-in pages. The current page's link is highlighted so you
// always know where you are (SKILL.md §16, Wayfinding).
export function AppNav() {
  const pathname = usePathname();
  // Unread alerts for the badge. Skipped until signed in; a not-yet-active
  // account gets an error, so it's only asked for once the user is active.
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const unread = useQuery(api.alerts.unreadCount, me?.status === "active" ? {} : "skip") ?? 0;
  // On a phone the links scroll sideways; keep the current page's link in
  // view so you can always see where you are.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);
  return (
    <header className="glass sticky top-0 z-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Logo href="/feed" />
        {/* On narrow screens the links scroll sideways instead of wrapping. */}
        <nav ref={nav} className="-mx-1 flex gap-1 overflow-x-auto">
          {LINKS.map(({ href, label }) => {
            const current = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`pressable whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${
                  current
                    ? "bg-foreground text-background"
                    : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                }`}
              >
                {label}
                {href === "/alerts" && unread > 0 && (
                  <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                    <span className="sr-only">, unread: </span>
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
