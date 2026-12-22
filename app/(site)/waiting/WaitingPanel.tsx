"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";

// Convex queries are live, so this page changes by itself the moment the
// parent approves or denies, with no refresh needed.
export function WaitingPanel() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const approval = useQuery(api.parentApprovals.mine, isAuthenticated ? {} : "skip");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
    else if (me === null) router.replace("/login");
    else if (me?.status === "needsProfile") router.replace("/signup");
  }, [isLoading, isAuthenticated, me, router]);

  async function logOut() {
    await signOut();
    router.replace("/");
  }

  if (!me || approval === undefined) {
    return <p className="text-center text-zinc-500" role="status">Loading…</p>;
  }

  if (me.status === "active") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="heading text-3xl">You&rsquo;re approved! 🎉</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Your parent said yes. Let&rsquo;s learn what you like.</p>
        <Link href="/quiz" className="btn-primary self-start">
          Take the taste quiz
        </Link>
      </div>
    );
  }

  if (me.status === "parentDenied") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="heading text-3xl">Your account wasn&rsquo;t approved</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Your parent decided not to approve this account, so it can&rsquo;t be used.
        </p>
        <button type="button" onClick={logOut} className="btn-secondary self-start">
          Log out
        </button>
      </div>
    );
  }

  const link = approval ? `${window.location.origin}/parent-approval/?code=${approval.token}` : null;
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="heading text-3xl">Almost there, {me.name}!</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Because you&rsquo;re under 18, a parent needs to approve your account.
          This page updates as soon as they answer.
        </p>
      </div>
      {link && approval && (
        <div className="flex flex-col gap-2 rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
          {/* TODO: later — email this link to the parent instead of showing it. */}
          <p className="text-sm">
            Email isn&rsquo;t set up yet, so instead of emailing{" "}
            <strong>{approval.parentEmail}</strong>, show your parent this link:
          </p>
          <div className="flex gap-2">
            <input readOnly value={link} className="input min-w-0 flex-1 text-sm" aria-label="Parent approval link" />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
              }}
              className="btn-secondary py-2"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </div>
      )}
      <button type="button" onClick={logOut} className="self-start text-sm font-medium text-zinc-500 hover:text-foreground">
        Log out
      </button>
    </div>
  );
}
