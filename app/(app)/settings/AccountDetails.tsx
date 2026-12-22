"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "@/convex/_generated/api";

// The signed-in user's details. (The page is only shown to signed-in users,
// so `me` is only briefly undefined while it loads.)
export function AccountDetails() {
  const me = useQuery(api.users.me);
  if (!me) return <p className="text-zinc-500">Loading…</p>;
  return (
    <>
      <Row label="Username" value={me.username ?? "—"} />
      <Row label="Name" value={me.name ?? "—"} />
      <Row label="Birthday" value={me.birthDate ? formatBirthday(me.birthDate) : "—"} />
      {/* TODO: Stage 8 — show Premium status from the subscriptions table. */}
      <Row label="Plan" value={<Link href="/premium" className="font-medium text-rose-600 hover:underline">Free · Upgrade</Link>} />
    </>
  );
}

export function AccountActions() {
  const me = useQuery(api.users.me);
  const { signOut } = useAuthActions();
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={async () => {
          await signOut();
          router.replace("/");
        }}
        className="btn-secondary"
      >
        Log out
      </button>
      {me?.isAdmin && (
        <Link href="/admin" className="btn-secondary">
          Admin
        </Link>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-zinc-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}

// "2009-03-14" → "March 14, 2009". Parsed as UTC so the day never shifts.
function formatBirthday(birthDate: string): string {
  return new Date(`${birthDate}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
