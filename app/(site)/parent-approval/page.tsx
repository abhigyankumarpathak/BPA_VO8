import type { Metadata } from "next";
import { Suspense } from "react";
import { ApprovalPanel } from "./ApprovalPanel";

export const metadata: Metadata = { title: "Parent approval" };

// The page a parent opens from the approval link (/parent-approval/?code=…).
// The code is read in the browser, so this works on our static site.
export default function ParentApproval() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
      {/* Reading the ?code= from the address needs a Suspense boundary on a
          static site (see node_modules/next/dist/docs, useSearchParams). */}
      <Suspense fallback={<p className="text-center text-zinc-500">Loading…</p>}>
        <ApprovalPanel />
      </Suspense>
    </div>
  );
}
