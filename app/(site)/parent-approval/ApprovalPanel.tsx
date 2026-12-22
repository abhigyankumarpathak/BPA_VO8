"use client";

import { useMutation, useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { ageOn } from "@/convex/lib/age";
import { errorMessage } from "@/lib/errors";

export function ApprovalPanel() {
  const code = useSearchParams().get("code") ?? "";
  const request = useQuery(api.parentApprovals.getByToken, { token: code });
  const decide = useMutation(api.parentApprovals.decide);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (request === undefined) {
    return <p className="text-center text-zinc-500" role="status">Loading…</p>;
  }
  if (request === null) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="heading text-3xl">This link doesn&rsquo;t work</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Check that you copied the whole link your teen shared with you.
        </p>
      </div>
    );
  }

  const { childName } = request;
  // The query updates live, so after deciding this shows the result.
  if (request.status !== "pending") {
    return (
      <div role="status" className="flex flex-col gap-2">
        <h1 className="heading text-3xl">{request.status === "approved" ? "Approved ✓" : "Not approved"}</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {request.status === "approved"
            ? `Thanks! ${childName}'s account is now active.`
            : `${childName}'s account won't be activated.`}
        </p>
      </div>
    );
  }

  const age = request.birthDate ? ageOn(request.birthDate, new Date()) : null;

  async function answer(approve: boolean) {
    setPending(true);
    setError(null);
    try {
      await decide({ token: code, approve });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div>
        <h1 className="heading text-3xl">Approve your teen&rsquo;s account</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          <strong className="text-foreground">{childName}</strong>
          {age !== null && ` (age ${age})`} wants to join Wishly. Their account
          stays locked until you decide.
        </p>
      </div>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-zinc-600 dark:text-zinc-400">
        <li>Wishly recommends products and keeps a wishlist for gift ideas.</li>
        <li>Wishlists are private unless your teen shares the link.</li>
        <li>We never sell personal data. Brands only see totals.</li>
        <li>Wishly doesn&rsquo;t sell anything itself. &ldquo;Buy&rdquo; opens the store&rsquo;s own website.</li>
      </ul>
      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button type="button" disabled={pending} onClick={() => answer(true)} className="btn-primary flex-1">
          Approve
        </button>
        <button type="button" disabled={pending} onClick={() => answer(false)} className="btn-secondary flex-1">
          Don&rsquo;t approve
        </button>
      </div>
      <p className="text-sm text-zinc-500">Your answer is final, so choose carefully.</p>
    </>
  );
}
