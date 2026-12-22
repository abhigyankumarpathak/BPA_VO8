"use client";

import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import { ADULT_AGE, ageOn, MIN_AGE } from "@/convex/lib/age";
import { errorMessage } from "@/lib/errors";

type About = { name: string; birthDate: string; parentEmail?: string };

// Sign-up happens in two parts:
// 1. Convex Auth creates the account (username + password).
// 2. users.completeProfile saves name and birthday and applies the age rules.
// Part 2 runs once the new session is ready. If the page is closed between
// the two, the account is still "needsProfile" and this page asks again.
export function SignUpForm() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const completeProfile = useMutation(api.users.completeProfile);

  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Profile details waiting to be saved once the session is ready.
  const [about, setAbout] = useState<About | null>(null);
  const saving = useRef(false);

  // Save the profile as soon as the new account is signed in.
  useEffect(() => {
    if (!about || saving.current || !isAuthenticated || me?.status !== "needsProfile") return;
    saving.current = true;
    completeProfile(about)
      .then(({ status }) => router.replace(status === "active" ? "/quiz" : "/waiting"))
      .catch((e) => {
        setError(errorMessage(e));
        setAbout(null);
      })
      .finally(() => {
        saving.current = false;
      });
  }, [about, isAuthenticated, me, completeProfile, router]);

  // Already signed in with a finished profile: nothing to do here.
  useEffect(() => {
    if (about || !me || me.status === "needsProfile") return;
    router.replace(me.status === "active" ? "/feed" : "/waiting");
  }, [about, me, router]);

  // Age from the birthday typed so far (null until it's a full date).
  const age = ageOn(birthDate, new Date());
  const tooYoung = age !== null && age < MIN_AGE;
  const needsParent = age !== null && age >= MIN_AGE && age < ADULT_AGE;
  // Signed in but sign-up wasn't finished: only ask for the profile part.
  const finishing = isAuthenticated && me?.status === "needsProfile";

  if (isLoading || (isAuthenticated && me === undefined) || about) {
    return <p className="text-center text-zinc-500" role="status">{about ? "Setting up your account…" : "Loading…"}</p>;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (age === null) return setError("Please enter a valid birthday.");
    if (tooYoung) return; // the message is already on screen
    const details: About = { name, birthDate, ...(needsParent ? { parentEmail } : {}) };

    if (finishing) {
      setAbout(details);
      return;
    }
    const result = await signUp({ username, password });
    if (result.status === "complete") {
      setAbout(details);
      return;
    }
    setError(signUpError(result.userError));
  }

  return (
    <>
      <div>
        <h1 className="heading text-3xl">{finishing ? "Finish setting up" : "Create your account"}</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          {finishing ? "Just a few details and you're in." : "Takes a minute. Then a quick quiz to learn your taste."}
        </p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="label">First name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={50} required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Birthday</span>
          <input
            className="input"
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            max={new Date().toISOString().slice(0, 10)}
            required
          />
          {!tooYoung && !needsParent && (
            <span className="text-sm text-zinc-500">
              You must be 13 or older. If you&rsquo;re under 18, a parent approves your account.
            </span>
          )}
        </label>

        {tooYoung && (
          <p role="alert" className="rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
            Sorry, Wishly is for ages 13 and up. Nothing you typed has been saved.
          </p>
        )}

        {needsParent && (
          <label className="flex flex-col gap-1.5">
            <span className="label">Parent&rsquo;s email</span>
            <input className="input" type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} autoComplete="off" required />
            <span className="text-sm text-zinc-500">
              Because you&rsquo;re under 18, a parent needs to approve your account before you can use it.
            </span>
          </label>
        )}

        {!finishing && (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="label">Username</span>
              {/* Static id/name help password managers save the login. */}
              <input id="username" name="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="label">Password</span>
              <input
                id="password"
                name="password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={DEFAULT_MIN_PASSWORD_LENGTH}
                required
              />
              <span className="text-sm text-zinc-500">At least {DEFAULT_MIN_PASSWORD_LENGTH} characters.</span>
            </label>
          </>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-rose-600">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending || tooYoung} className="btn-primary mt-2">
          {pending ? "Creating account…" : finishing ? "Save" : "Create account"}
        </button>
      </form>
      {!finishing && (
        <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-rose-600 hover:underline">
            Log in
          </Link>
        </p>
      )}
    </>
  );
}

type SignUpError = Extract<
  Awaited<ReturnType<ReturnType<typeof useSignUpWithUsernamePassword>["signUp"]>>,
  { status: "error" }
>["userError"];

// Plain-English messages for each sign-up problem Convex Auth can report.
function signUpError(userError: SignUpError): string {
  switch (userError.error) {
    case "USERNAME_TAKEN":
      return "That username is already taken.";
    case "USERNAME_TOO_SHORT":
      return `Username must be at least ${userError.minimumLength} characters.`;
    case "USERNAME_TOO_LONG":
      return `Username must be at most ${userError.maximumLength} characters.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Username can't start or end with a space.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Username contains characters that aren't allowed.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${userError.maximumLength} characters.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password can't start or end with a space.";
    case "PASSWORD_TOO_COMMON":
      return "That password is too common. Please choose a different one.";
    case "OTHER_ERROR":
      console.error("Sign-up failed:", userError.cause);
      return "Something went wrong. Please try again.";
    default:
      userError satisfies never;
      return "Something went wrong. Please try again.";
  }
}
