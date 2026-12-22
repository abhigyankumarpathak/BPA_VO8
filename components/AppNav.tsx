"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/SiteHeader";

const LINKS = [
  { href: "/feed", label: "For You" },
  { href: "/swipe", label: "Refine taste" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/premium", label: "Premium" },
  { href: "/settings", label: "Settings" },
];

// Header for signed-in pages. The current page's link is highlighted so you
// always know where you are (SKILL.md §16, Wayfinding).
export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="glass sticky top-0 z-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Logo href="/feed" />
        {/* On narrow screens the links scroll sideways instead of wrapping. */}
        <nav className="-mx-1 flex gap-1 overflow-x-auto">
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
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
