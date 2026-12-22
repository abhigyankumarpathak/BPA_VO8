"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// TODO: Stage 3 — replace with real Convex Auth sign-up / log-in.
// For now the form only checks that required fields are filled in (the
// browser does that before onSubmit runs), then moves to the next page.
// Nothing typed here is sent or saved anywhere.
export function DemoForm({ next, children }: { next: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(next);
      }}
    >
      {children}
    </form>
  );
}
