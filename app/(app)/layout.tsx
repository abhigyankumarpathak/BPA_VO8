import type { ReactNode } from "react";
import { AppNav } from "@/components/AppNav";

// Pages for signed-in users. The (app) folder name groups routes without
// adding to the URL.
// TODO: Stage 3 — send signed-out visitors to /login.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
        {children}
      </main>
    </>
  );
}
