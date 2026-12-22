"use client";

import Link from "next/link";
import { useState } from "react";

// TODO: Stage 4 — real questions; answers become tags in tasteProfiles.
const STYLES = ["Cozy", "Minimalist", "Streetwear", "Sporty", "Artsy", "Techie"];
const HOBBIES = ["Gaming", "Music", "Reading", "Cooking", "Outdoors", "Art", "Sports", "Travel"];
const BUDGETS = ["Under $25", "$25–$75", "$75+"];

export function QuizForm() {
  const [styles, setStyles] = useState<string[]>([]);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [budget, setBudget] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-8">
      <ChipGroup title="Your style" options={STYLES} selected={styles} onChange={setStyles} />
      <ChipGroup title="Your hobbies" options={HOBBIES} selected={hobbies} onChange={setHobbies} />
      <ChipGroup
        title="Your usual budget"
        options={BUDGETS}
        selected={budget ? [budget] : []}
        onChange={(next) => setBudget(next.at(-1) ?? null)} // pick only one
      />
      <Link href="/feed" className="btn-primary self-start">
        See my picks
      </Link>
    </div>
  );
}

function ChipGroup({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="heading mb-3 text-lg">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isOn}
              onClick={() =>
                onChange(isOn ? selected.filter((s) => s !== option) : [...selected, option])
              }
              className={`pressable rounded-full border px-4 py-2 font-medium ${
                isOn
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
