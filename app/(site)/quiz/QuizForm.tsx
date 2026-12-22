"use client";

import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import {
  BUDGET_OPTIONS,
  HOBBY_OPTIONS,
  STYLE_OPTIONS,
  type Budget,
  type Quality,
} from "@/convex/lib/taste";
import { errorMessage } from "@/lib/errors";

// Waits for any earlier answers to load, so retaking the quiz starts from them.
export function QuizForm() {
  const profile = useQuery(api.taste.myProfile);
  if (profile === undefined) return <p className="text-zinc-500" role="status">Loading…</p>;
  return (
    <QuizFields
      initialStyles={(profile?.styles ?? []) as Quality[]}
      initialHobbies={(profile?.hobbies ?? []) as Quality[]}
      initialBudget={profile?.budget ?? null}
      retaking={profile !== null}
    />
  );
}

function QuizFields(props: {
  initialStyles: Quality[];
  initialHobbies: Quality[];
  initialBudget: Budget | null;
  retaking: boolean;
}) {
  const router = useRouter();
  const saveQuiz = useMutation(api.taste.saveQuiz);
  const [styles, setStyles] = useState(props.initialStyles);
  const [hobbies, setHobbies] = useState(props.initialHobbies);
  const [budget, setBudget] = useState(props.initialBudget);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = styles.length + hobbies.length > 0 && budget !== null;

  async function submit() {
    if (!budget) return;
    setSaving(true);
    setError(null);
    try {
      await saveQuiz({ styles, hobbies, budget });
      router.push("/feed");
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <ChipGroup title="Your style" options={STYLE_OPTIONS} selected={styles} onChange={setStyles} />
      <ChipGroup title="Your hobbies" options={HOBBY_OPTIONS} selected={hobbies} onChange={setHobbies} />
      <ChipGroup
        title="Your usual budget for a gift"
        options={BUDGET_OPTIONS}
        selected={budget ? [budget] : []}
        onChange={(next) => setBudget(next.at(-1) ?? null)} // pick only one
      />
      {props.retaking && (
        <p className="text-sm text-zinc-500">
          Saving new answers restarts what Wishly has learned about your taste.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600">
          {error}
        </p>
      )}
      <button type="button" disabled={!ready || saving} onClick={submit} className="btn-primary self-start">
        {saving ? "Saving…" : "See my picks"}
      </button>
      {!ready && <p className="-mt-6 text-sm text-zinc-500">Pick at least one style or hobby, and a budget.</p>}
    </div>
  );
}

function ChipGroup<Id extends string>({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: readonly { id: Id; label: string }[];
  selected: Id[];
  onChange: (next: Id[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="heading mb-3 text-lg">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ id, label }) => {
          const isOn = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isOn}
              onClick={() => onChange(isOn ? selected.filter((s) => s !== id) : [...selected, id])}
              className={`pressable rounded-full border px-4 py-2 font-medium ${
                isOn
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
