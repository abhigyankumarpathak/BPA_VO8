"use client";

import { useState } from "react";

// TODO: Stage 3 — save the decision to parentApprovals and unlock the account.
export function ApprovalButtons() {
  const [decision, setDecision] = useState<"approved" | "denied" | null>(null);

  if (decision) {
    return (
      <div role="status" className="rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
        {decision === "approved"
          ? "Thanks! Alex's account is now active."
          : "Got it. Alex's account won't be activated."}{" "}
        <button type="button" onClick={() => setDecision(null)} className="font-medium text-rose-600 hover:underline">
          Change answer
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <button type="button" onClick={() => setDecision("approved")} className="btn-primary flex-1">
        Approve
      </button>
      <button type="button" onClick={() => setDecision("denied")} className="btn-secondary flex-1">
        Don&rsquo;t approve
      </button>
    </div>
  );
}
