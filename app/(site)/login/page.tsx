import type { Metadata } from "next";
import { LogInForm } from "./LogInForm";

export const metadata: Metadata = { title: "Log in" };

export default function LogIn() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="heading text-3xl">Welcome back</h1>
      <LogInForm />
    </div>
  );
}
