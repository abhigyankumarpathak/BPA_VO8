"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errorMessage } from "@/lib/errors";
import { SwipeCard, type Direction, type Leaving, type SwipeCardData } from "./SwipeCard";

type Decision = { productId: Id<"products">; kind: "swipeRight" | "swipeLeft" };

// One "Refine my taste" session: up to 20 cards the taste model is least
// sure about (convex/swipe.ts). Each swipe is one learning step
// (taste.recordSignal). Drag, the buttons, or ← / → all work, and Undo takes
// the last swipe back exactly.
export function SwipeDeck() {
  const dealDeck = useMutation(api.swipe.deck);
  const recordSignal = useMutation(api.taste.recordSignal);
  const undoSignal = useMutation(api.taste.undoSignal);

  const [cards, setCards] = useState<SwipeCardData[] | null>(null);
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  // Cards still flying off screen, by product id.
  const [leaving, setLeaving] = useState<Record<string, Leaving>>({});
  const [error, setError] = useState<string | null>(null);

  // Deal the first session once (the ref stops React's development
  // double-run from dealing twice).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    dealDeck()
      .then(setCards)
      .catch((e) => setError(errorMessage(e)));
  }, [dealDeck]);

  const keepGoing = () => {
    setCards(null);
    setIndex(0);
    setDecisions([]);
    setLeaving({});
    dealDeck()
      .then(setCards)
      .catch((e) => setError(errorMessage(e)));
  };

  const decide = (dir: Direction, velocity: number) => {
    const card = cards?.[index];
    if (!card) return;
    const kind = dir === 1 ? "swipeRight" : "swipeLeft";
    setLeaving((l) => ({ ...l, [card.productId]: { dir, velocity } }));
    setDecisions((d) => [...d, { productId: card.productId, kind }]);
    setIndex((i) => i + 1);
    navigator.vibrate?.(8); // a tiny tap on phones that support it (SKILL.md §13)
    recordSignal({ productId: card.productId, kind }).catch((e) => setError(errorMessage(e)));
  };

  const undo = () => {
    const last = decisions.at(-1);
    if (!last) return;
    setDecisions((d) => d.slice(0, -1));
    setLeaving((l) => {
      const rest = { ...l };
      delete rest[last.productId];
      return rest;
    });
    setIndex((i) => i - 1);
    undoSignal({ productId: last.productId }).catch((e) => setError(errorMessage(e)));
  };

  // ← and → swipe on desktop (held keys don't repeat-swipe).
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === "ArrowRight") decide(1, 1400);
    if (e.key === "ArrowLeft") decide(-1, -1400);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (error) {
    return (
      <p className="rounded-2xl bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">
        {error}
      </p>
    );
  }
  if (cards === null) {
    return <p className="py-16 text-center text-zinc-500" role="status">Dealing your cards…</p>;
  }
  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-zinc-100 p-8 text-center dark:bg-zinc-900">
        <p className="heading text-xl">You&rsquo;ve rated everything</p>
        <p className="text-zinc-600 dark:text-zinc-400">There&rsquo;s nothing left to swipe on for now.</p>
        <Link href="/feed" className="btn-primary">Back to my feed</Link>
      </div>
    );
  }

  if (index >= cards.length) {
    return <SessionDone decisions={decisions} onKeepGoing={keepGoing} onUndo={undo} />;
  }

  // Draw the next card underneath, the top card, and any still flying off.
  const visible = cards
    .map((card, i) => ({ card, i }))
    .filter(({ card, i }) => i === index || i === index + 1 || leaving[card.productId]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-500" aria-live="polite">
        {index + 1} of {cards.length}
      </p>
      <div className="relative aspect-[3/4] w-full">
        {visible.map(({ card, i }) => (
          <SwipeCard
            key={card.productId}
            card={card}
            position={leaving[card.productId] ? "leaving" : i === index ? "top" : "next"}
            leaving={leaving[card.productId] ?? null}
            onRelease={decide}
            onGone={() =>
              setLeaving((l) => {
                const rest = { ...l };
                delete rest[card.productId];
                return rest;
              })
            }
          />
        ))}
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => decide(-1, -1400)} className="btn-secondary pressable flex-1">
          ← Not for me
        </button>
        <button type="button" onClick={() => decide(1, 1400)} className="btn-primary pressable flex-1">
          Love it →
        </button>
      </div>
      <div className="flex items-center justify-between text-sm text-zinc-500">
        <span>Drag the card, or use the ← → keys.</span>
        <button
          type="button"
          onClick={undo}
          disabled={decisions.length === 0}
          className="font-medium text-rose-600 hover:underline disabled:text-zinc-400 disabled:no-underline"
        >
          Undo
        </button>
      </div>
    </div>
  );
}

// End of a session: what changed, then another round or back to the feed.
function SessionDone({
  decisions,
  onKeepGoing,
  onUndo,
}: {
  decisions: Decision[];
  onKeepGoing: () => void;
  onUndo: () => void;
}) {
  const profile = useQuery(api.taste.myProfile);
  const loved = decisions.filter((d) => d.kind === "swipeRight").length;
  // The qualities the model now weighs most, to show it learned something.
  const top = profile
    ? Object.entries(profile.tagScores)
        .filter(([, score]) => score > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([quality]) => quality)
    : [];

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-zinc-100 p-8 text-center dark:bg-zinc-900">
      <p className="heading text-2xl">Your feed is updated</p>
      <p className="text-zinc-600 dark:text-zinc-400">
        You loved {loved} of {decisions.length}.
        {top.length > 0 && (
          <>
            {" "}Wishly now thinks you like <b>{top.join(", ")}</b>.
          </>
        )}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onKeepGoing} className="btn-secondary pressable">
          Keep going
        </button>
        <Link href="/feed" className="btn-primary pressable">
          Back to my feed
        </Link>
      </div>
      <button type="button" onClick={onUndo} className="text-sm font-medium text-rose-600 hover:underline">
        Undo last swipe
      </button>
    </div>
  );
}
