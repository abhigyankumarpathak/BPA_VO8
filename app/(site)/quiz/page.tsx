import type { Metadata } from "next";
import { AccountGate } from "@/components/AccountGate";
import { QuizForm } from "./QuizForm";

export const metadata: Metadata = { title: "Taste quiz" };

export default function Quiz() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <div>
        <h1 className="heading text-3xl">What are you into?</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Pick as many as you like. You can change these any time.
        </p>
      </div>
      {/* Only for signed-in, active accounts. */}
      <AccountGate>
        <QuizForm />
      </AccountGate>
    </div>
  );
}
