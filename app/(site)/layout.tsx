import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";

// Public pages: anyone can see these without an account.
// The (site) folder name groups routes without adding to the URL.
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-800">
        Wishly · Wilmington, Delaware · We never sell your data.
      </footer>
    </>
  );
}
