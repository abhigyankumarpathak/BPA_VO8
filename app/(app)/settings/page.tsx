import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Settings" };

// TODO: Stage 3 — real account details. Stage 9 — save notification choices.
export default function Settings() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <h1 className="heading text-3xl">Settings</h1>

      <Section title="Notifications">
        <Toggle label="Price-drop alerts" hint="Email me when something I'm watching gets cheaper." />
        <Toggle label="Birthday and holiday reminders" hint="Remind people I've shared my wishlist with before my birthday and holidays." />
      </Section>

      <Section title="Account">
        <Row label="Name" value="Alex" />
        <Row label="Email" value="alex@example.com" />
        <Row label="Birthday" value="March 14" />
        <Row label="Plan" value={<Link href="/premium" className="font-medium text-rose-600 hover:underline">Free · Upgrade</Link>} />
      </Section>

      <Section title="Privacy">
        <p className="text-zinc-600 dark:text-zinc-400">
          We never sell or share your personal data. Brands only ever see
          totals, like how many people viewed a listing.
        </p>
      </Section>

      <div className="flex flex-wrap gap-3">
        <Link href="/" className="btn-secondary">
          Log out
        </Link>
        {/* TODO: Stage 3 — only show this to admins (users.isAdmin). */}
        <Link href="/admin" className="btn-secondary">
          Admin
        </Link>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="heading text-xl">{title}</h2>
      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
        {children}
      </div>
    </section>
  );
}

function Toggle({ label, hint }: { label: string; hint: string }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" defaultChecked className="mt-1 size-4 accent-rose-600" />
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-sm text-zinc-500">{hint}</span>
      </span>
    </label>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-zinc-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}
