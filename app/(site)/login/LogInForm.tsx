"use client";

import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";

export function LogInForm() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Once signed in, go to the feed. Its account check sends people who still
  // need to finish sign-up or wait for a parent to the right page.
  useEffect(() => {
    if (me) router.replace("/feed");
  }, [me, router]);

  return (
    <>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          const result = await signIn({ username, password });
          if (result.status === "complete") return; // the effect above takes over
          setError(() => {
            switch (result.userError.error) {
              case "USER_NOT_FOUND":
                return "No account exists with that username.";
              case "INVALID_CREDENTIALS":
                return "Incorrect username or password.";
              case "PASSWORD_TOO_SHORT":
              case "PASSWORD_TOO_LONG":
              case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
                return "Incorrect username or password.";
              case "RATE_LIMITED":
                return `Too many attempts. Try again in ${Math.ceil(result.userError.retryAfterMs / 1000)} seconds.`;
              case "OTHER_ERROR":
                console.error("Log-in failed:", result.userError.cause);
                return "Something went wrong. Please try again.";
              default:
                result.userError satisfies never;
                return "Something went wrong. Please try again.";
            }
          });
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="label">Username</span>
          <input id="username" name="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required disabled={pending} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Password</span>
          <input id="password" name="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required disabled={pending} />
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-rose-600">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary mt-2">
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        New to Wishly?{" "}
        <Link href="/signup" className="font-medium text-rose-600 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
