"use client";

import { useConvexAuth, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";

type Me = FunctionReturnType<typeof api.users.me>;

// Where a visitor must go instead of this page, or null if they can stay.
// The site is static, so this check runs in the browser; the Convex functions
// behind each page do their own checks too.
function redirectFor(isLoading: boolean, isAuthenticated: boolean, me: Me | undefined) {
  if (isLoading) return null;
  if (!isAuthenticated) return "/login";
  if (me === undefined) return null; // still loading
  if (me === null) return "/login";
  if (me.status === "needsProfile") return "/signup";
  if (me.status !== "active") return "/waiting"; // waiting for (or denied by) a parent
  return null;
}

// Shows its children only to signed-in users with an active account.
// `adminOnly` also requires users.isAdmin.
export function AccountGate({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const router = useRouter();
  const redirect = redirectFor(isLoading, isAuthenticated, me);

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  if (redirect || isLoading || !me) {
    return <p className="py-16 text-center text-zinc-500" role="status">Loading…</p>;
  }
  if (adminOnly && !me.isAdmin) {
    return <p className="py-16 text-center text-zinc-500">This page is for Wishly admins only.</p>;
  }
  return children;
}
