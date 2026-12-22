"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { QUALITIES } from "@/convex/lib/taste";
import { errorMessage } from "@/lib/errors";
import { formatPrice } from "@/lib/format";

type Overview = FunctionReturnType<typeof api.admin.overview>;
type Totals = Overview["sponsoredTotals"];

// The admin page: business totals, paid listings and forms to add more.
// Every number is a total; nothing identifies a user.
export function AdminDashboard() {
  const data = useQuery(api.admin.overview);
  if (data === undefined) {
    return <p className="py-16 text-center text-zinc-500" role="status">Loading…</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="heading text-3xl">Admin</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Revenue and paid listings. Numbers are totals only: brands and shops
          never see who viewed or clicked.
        </p>
      </div>

      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Premium members" value={data.premiumMembers.toLocaleString("en-US")} />
        <Stat label="Premium revenue / month" value={formatPrice(data.premiumMonthlyCents)} />
        <Stat label="Sponsored views · clicks" value={viewsAndClicks(data.sponsoredTotals)} hint={ctrText(data.sponsoredTotals)} />
        <Stat label="Local Picks views · clicks" value={viewsAndClicks(data.localTotals)} hint={ctrText(data.localTotals)} />
      </section>

      <ListingSection title="Local Picks" form={(close) => <AddLocalPick onDone={close} />}>
        <ListingTable
          kind="local"
          columns={["Shop", "Neighborhood", "Product", "Price"]}
          rows={data.local.map((l) => ({ ...l, cells: [l.shopName, l.area, l.product, l.priceCents === null ? "—" : formatPrice(l.priceCents)] }))}
        />
      </ListingSection>

      <ListingSection title="Sponsored" form={(close) => <AddSponsored onDone={close} />}>
        <ListingTable
          kind="sponsored"
          columns={["Brand", "Product", "Shown to people who like"]}
          rows={data.sponsored.map((l) => ({ ...l, cells: [l.brandName, l.product, l.targetTags.join(", ")] }))}
        />
      </ListingSection>

      <PriceDropDemo />
    </div>
  );
}

const viewsAndClicks = (t: Totals) => `${t.impressions.toLocaleString("en-US")} · ${t.clicks.toLocaleString("en-US")}`;
const ctrText = (t: Totals) =>
  t.impressions === 0 ? "No views yet" : `${((t.clicks / t.impressions) * 100).toFixed(1)}% click rate`;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="heading mt-1 text-2xl tabular-nums">{value}</p>
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

function ListingSection({
  title,
  form,
  children,
}: {
  title: string;
  form: (close: () => void) => ReactNode;
  children: ReactNode;
}) {
  const [adding, setAdding] = useState(false);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="heading text-xl">{title}</h2>
        <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className="btn-secondary py-2 text-sm">
          {adding ? "Close" : "+ Add listing"}
        </button>
      </div>
      {adding && form(() => setAdding(false))}
      {children}
    </section>
  );
}

type Row = {
  id: string;
  status: "active" | "paused";
  impressions: number;
  clicks: number;
  ctr: number | null;
  cells: string[];
};

function ListingTable({ kind, columns, rows }: { kind: "sponsored" | "local"; columns: string[]; rows: Row[] }) {
  const setStatus = useMutation(api.admin.setStatus);
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-zinc-500 dark:border-zinc-700">No listings yet.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-500 dark:bg-zinc-900">
          <tr>
            {[...columns, "Views", "Clicks", "Click rate", "Status"].map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {rows.map((row) => (
            <tr key={row.id} className={row.status === "paused" ? "text-zinc-400" : ""}>
              {row.cells.map((cell, i) => (
                <td key={i} className="whitespace-nowrap px-4 py-2.5">{cell}</td>
              ))}
              <td className="px-4 py-2.5 tabular-nums">{row.impressions.toLocaleString("en-US")}</td>
              <td className="px-4 py-2.5 tabular-nums">{row.clicks.toLocaleString("en-US")}</td>
              <td className="px-4 py-2.5 tabular-nums">{row.ctr === null ? "—" : `${row.ctr}%`}</td>
              <td className="px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => setStatus({ kind, id: row.id, status: row.status === "active" ? "paused" : "active" })}
                  className={`pressable rounded-full px-3 py-1 text-xs font-medium ${
                    row.status === "active"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                  aria-label={`${row.status === "active" ? "Pause" : "Resume"} ${row.cells[0]}`}
                >
                  {row.status === "active" ? "Active · Pause" : "Paused · Resume"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Shared form behavior: submit, show the server's error message, close on success.
function useSubmit(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent, action: () => Promise<unknown>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, submit };
}

const FIELD = "rounded-xl border border-zinc-300 bg-background px-3 py-2 dark:border-zinc-700";
const FORM = "flex flex-col gap-4 rounded-2xl bg-zinc-50 p-5 dark:bg-zinc-900";

// Pick 1–3 taste qualities. For a product, the first one picked is its
// strongest quality.
function QualityPicker({ legend, value, onChange }: { legend: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {QUALITIES.map((q) => {
          const on = value.includes(q);
          return (
            <button
              key={q}
              type="button"
              aria-pressed={on}
              disabled={!on && value.length >= 3}
              onClick={() => onChange(on ? value.filter((x) => x !== q) : [...value, q])}
              className={`pressable rounded-full border px-3 py-1 text-sm disabled:opacity-40 ${
                on ? "border-rose-600 bg-rose-600 text-white" : "border-zinc-300 dark:border-zinc-700"
              }`}
            >
              {q}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function AddLocalPick({ onDone }: { onDone: () => void }) {
  const add = useMutation(api.admin.addLocalPick);
  const { busy, error, submit } = useSubmit(onDone);
  const [qualities, setQualities] = useState<string[]>([]);

  return (
    <form
      className={FORM}
      onSubmit={(e) => {
        const f = new FormData(e.currentTarget);
        const text = (name: string) => String(f.get(name) ?? "");
        void submit(e, () =>
          add({
            shopName: text("shop"),
            area: text("area"),
            productName: text("product"),
            emoji: text("emoji"),
            priceDollars: Number(text("price")),
            description: text("description"),
            qualities,
          }),
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">Shop name<input name="shop" required maxLength={40} className={FIELD} /></label>
        <label className="flex flex-col gap-1 text-sm font-medium">Neighborhood<input name="area" required maxLength={40} placeholder="e.g. Trolley Square" className={FIELD} /></label>
        <label className="flex flex-col gap-1 text-sm font-medium">Product name<input name="product" required maxLength={60} className={FIELD} /></label>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium">Emoji<input name="emoji" required maxLength={8} placeholder="🎁" className={FIELD} /></label>
          <label className="flex flex-col gap-1 text-sm font-medium">Price ($)<input name="price" type="number" required min={1} max={1000} step="0.01" className={FIELD} /></label>
        </div>
      </div>
      <label className="flex flex-col gap-1 text-sm font-medium">Description<input name="description" required maxLength={200} className={FIELD} /></label>
      <QualityPicker legend="Qualities (1–3, strongest first)" value={qualities} onChange={setQualities} />
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button type="submit" disabled={busy || qualities.length === 0} className="btn-primary self-start">
        {busy ? "Adding…" : "Add Local Pick"}
      </button>
    </form>
  );
}

function AddSponsored({ onDone }: { onDone: () => void }) {
  const add = useMutation(api.admin.addSponsored);
  const names = useQuery(api.admin.catalogNames);
  const { busy, error, submit } = useSubmit(onDone);
  const [targets, setTargets] = useState<string[]>([]);

  return (
    <form
      className={FORM}
      onSubmit={(e) => {
        const f = new FormData(e.currentTarget);
        void submit(e, () =>
          add({ brandName: String(f.get("brand") ?? ""), productName: String(f.get("product") ?? ""), targets }),
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">Brand name<input name="brand" required maxLength={40} className={FIELD} /></label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Catalog product
          <input name="product" required list="catalog-names" placeholder="Start typing a product" className={FIELD} />
          <datalist id="catalog-names">
            {names?.map((n) => <option key={n} value={n} />)}
          </datalist>
        </label>
      </div>
      <QualityPicker legend="Show to people who like (1–3)" value={targets} onChange={setTargets} />
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button type="submit" disabled={busy || targets.length === 0} className="btn-primary self-start">
        {busy ? "Adding…" : "Add sponsored listing"}
      </button>
    </form>
  );
}

// For the presentation: lower a product's price and watch the alert arrive
// for everyone who tapped "Alert me" on it (convex/admin.ts setPrice).
function PriceDropDemo() {
  const setPrice = useMutation(api.admin.setPrice);
  const names = useQuery(api.admin.catalogNames);
  const [result, setResult] = useState<string | null>(null);
  const { busy, error, submit } = useSubmit(() => {});

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="heading text-xl">Demo: price drop</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Set a product&rsquo;s lowest price. Everyone with &ldquo;Alert me&rdquo; on it gets an alert right away.
        </p>
      </div>
      <form
        className={FORM}
        onSubmit={(e) => {
          const f = new FormData(e.currentTarget);
          setResult(null);
          void submit(e, async () =>
            setResult(await setPrice({ productName: String(f.get("product") ?? ""), priceDollars: Number(f.get("price")) })),
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Product
            <input name="product" required list="price-names" placeholder="Start typing a product" className={FIELD} />
            <datalist id="price-names">
              {names?.map((n) => <option key={n} value={n} />)}
            </datalist>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">New price ($)<input name="price" type="number" required min={1} max={1000} step="0.01" className={FIELD} /></label>
        </div>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        {result && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{result}</p>}
        <button type="submit" disabled={busy} className="btn-primary self-start">{busy ? "Updating…" : "Drop the price"}</button>
      </form>
    </section>
  );
}
