import type { Metadata } from "next";
import Link from "next/link";
import { DemoForm } from "@/components/DemoForm";

export const metadata: Metadata = { title: "Log in" };

// TODO: Stage 3 — real log-in with Convex Auth.
export default function LogIn() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="heading text-3xl">Welcome back</h1>
      <DemoForm next="/feed">
        <label className="flex flex-col gap-1.5">
          <span className="label">Email</span>
          <input className="input" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Password</span>
          <input className="input" name="password" type="password" autoComplete="current-password" required />
        </label>
        <button type="submit" className="btn-primary mt-2">
          Log in
        </button>
      </DemoForm>
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        New to Wishly?{" "}
        <Link href="/signup" className="font-medium text-rose-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
