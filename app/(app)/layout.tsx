import type { ReactNode } from "react";
import { AccountGate } from "@/components/AccountGate";
import { AppNav } from "@/components/AppNav";

// Pages for signed-in users. The (app) folder name groups routes without
// adding to the URL. AccountGate sends everyone else to log in, finish
// sign-up, or wait for parent approval.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
        <AccountGate>{children}</AccountGate>
      </main>
    </>
  );
}
