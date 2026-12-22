import type { Metadata } from "next";
import { AlertsList } from "./AlertsList";

export const metadata: Metadata = { title: "Alerts" };

// Price drops and gift reminders (convex/alerts.ts, convex/reminders.ts).
export default function Alerts() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="heading text-3xl">Alerts</h1>
      <AlertsList />
    </div>
  );
}
