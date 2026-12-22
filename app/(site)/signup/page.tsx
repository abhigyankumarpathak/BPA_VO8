import type { Metadata } from "next";
import Link from "next/link";
import { DemoForm } from "@/components/DemoForm";

export const metadata: Metadata = { title: "Sign up" };

// TODO: Stage 3 — real sign-up with Convex Auth, plus the age check:
// under 13 is blocked; 13–17 emails a parent and waits for approval.
export default function SignUp() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <div>
        <h1 className="heading text-3xl">Create your account</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Takes a minute. Then a quick quiz to learn your taste.
        </p>
      </div>
      <DemoForm next="/quiz">
        <label className="flex flex-col gap-1.5">
          <span className="label">First name</span>
          <input className="input" name="name" autoComplete="given-name" required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Email</span>
          <input className="input" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Password</span>
          <input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Birthday</span>
          <input className="input" name="birthDate" type="date" required />
          <span className="text-sm text-zinc-500">
            You must be 13 or older. If you&rsquo;re under 18, we&rsquo;ll
            email a parent to approve your account.
          </span>
        </label>
        <button type="submit" className="btn-primary mt-2">
          Continue
        </button>
      </DemoForm>
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-rose-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
