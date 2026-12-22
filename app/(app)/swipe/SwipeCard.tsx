"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { ProductImage } from "@/components/ProductImage";
import type { Id } from "@/convex/_generated/dataModel";
import { formatPrice } from "@/lib/format";
import { animateSpring, prefersReducedMotion, projectMomentum, type Spring } from "@/lib/spring";

export type SwipeCardData = {
  productId: Id<"products">;
  name: string;
  category: string;
  emoji: string | null;
  description: string;
  bestPriceCents: number;
};
export type Direction = 1 | -1; // 1 = right (love it), -1 = left (not for me)
export type Leaving = { dir: Direction; velocity: number };

// How the card moves (SKILL.md §1–6):
// - It follows the finger 1:1 from where it was grabbed, after 8px of
//   movement (so a tap or a vertical scroll doesn't start a drag).
// - On release, the finger's speed is projected forward like a flick. If the
//   card would land past half its width, the swipe counts; otherwise it
//   springs back with a little bounce, keeping the finger's speed.
// - Every animation starts from where the card is right now, so it can be
//   grabbed mid-flight, and Undo can pull a card back while it's flying off.
export function SwipeCard({
  card,
  position,
  leaving,
  onRelease,
  onGone,
}: {
  card: SwipeCardData;
  position: "top" | "next" | "leaving";
  leaving: Leaving | null;
  onRelease: (dir: Direction, velocity: number) => void;
  onGone: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const loveRef = useRef<HTMLSpanElement>(null);
  const nopeRef = useRef<HTMLSpanElement>(null);
  const x = useRef(0);
  const spring = useRef<Spring | null>(null);
  const drag = useRef<{
    pointerId: number;
    grabOffset: number; // where on the card the finger grabbed it
    startX: number;
    dragging: boolean;
    history: { t: number; x: number }[]; // recent positions, for release speed
  } | null>(null);

  // Move the card and fade in the "Love it" / "Not for me" stamp that hints
  // where it's heading (SKILL.md §8). Written straight to the element, not
  // React state, so dragging stays smooth.
  const moveTo = (value: number) => {
    x.current = value;
    const el = cardRef.current;
    if (!el) return;
    const width = el.offsetWidth || 320;
    el.style.transform = `translateX(${value}px) rotate(${(value / width) * 8}deg)`;
    const strength = Math.min(Math.abs(value) / (width * 0.35), 1);
    if (loveRef.current) loveRef.current.style.opacity = String(value > 0 ? strength : 0);
    if (nopeRef.current) nopeRef.current.style.opacity = String(value < 0 ? strength : 0);
  };

  const springTo = (to: number, velocity: number, damping: number, response: number, onDone?: () => void) => {
    spring.current?.stop();
    spring.current = animateSpring({ from: x.current, to, velocity, damping, response, onUpdate: moveTo, onDone });
  };

  const finish = useEffectEvent(() => onGone());

  // Fly off when the card is decided; come back if the decision is undone.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (leaving) {
      if (prefersReducedMotion()) {
        // A gentle fade instead of a throw (SKILL.md §14).
        el.style.transition = "opacity 200ms ease";
        el.style.opacity = "0";
        const timer = setTimeout(finish, 200);
        return () => clearTimeout(timer);
      }
      // Keep the throw's speed, but make sure a key press or button still
      // sends it off briskly in the right direction.
      const velocity = leaving.velocity * leaving.dir > 800 ? leaving.velocity : leaving.dir * 1400;
      springTo(leaving.dir * el.offsetWidth * 1.6, velocity, 1, 0.35, finish);
    } else if (x.current !== 0) {
      // Undo: catch the card wherever it is and bring it home, carrying its
      // current speed so there's no jolt (SKILL.md §3).
      el.style.opacity = "1";
      springTo(0, spring.current?.velocity() ?? 0, 0.8, 0.4);
    }
    // springTo/moveTo only touch refs, so leaving is the only real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  useEffect(() => () => spring.current?.stop(), []);

  const interactive = position === "top";

  return (
    <div
      className={`absolute inset-0 transition-transform duration-200 ease-out ${
        position === "next" ? "translate-y-3 scale-95" : ""
      }`}
      style={{ zIndex: position === "leaving" ? 30 : position === "top" ? 20 : 10 }}
      aria-hidden={!interactive}
    >
      <div
        ref={cardRef}
        className={`flex h-full flex-col gap-3 rounded-3xl border border-zinc-200 bg-white p-4 shadow-xl select-none dark:border-zinc-800 dark:bg-zinc-950 ${
          interactive ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""
        }`}
        onPointerDown={(e) => {
          if (!interactive || (e.pointerType === "mouse" && e.button !== 0)) return;
          // Grabbing a card mid-animation stops it right where it is.
          spring.current?.stop();
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            pointerId: e.pointerId,
            grabOffset: e.clientX - x.current,
            startX: e.clientX,
            dragging: false,
            history: [{ t: e.timeStamp, x: x.current }],
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.pointerId !== e.pointerId) return;
          if (!d.dragging) {
            if (Math.abs(e.clientX - d.startX) < 8) return;
            d.dragging = true;
          }
          const next = e.clientX - d.grabOffset;
          moveTo(next);
          d.history.push({ t: e.timeStamp, x: next });
          if (d.history.length > 8) d.history.shift();
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.pointerId !== e.pointerId) return;
          drag.current = null;
          // Release speed from the last 100ms of movement.
          const recent = d.history.filter((h) => e.timeStamp - h.t < 100);
          let velocity = 0;
          if (recent.length >= 2) {
            const first = recent[0];
            const last = recent[recent.length - 1];
            const seconds = (last.t - first.t) / 1000;
            if (seconds > 0) velocity = (last.x - first.x) / seconds;
          }
          const width = cardRef.current?.offsetWidth ?? 320;
          const landing = x.current + projectMomentum(velocity);
          if (Math.abs(landing) > width * 0.5) {
            onRelease(landing > 0 ? 1 : -1, velocity);
          } else {
            springTo(0, velocity, d.dragging ? 0.8 : 1, 0.4);
          }
        }}
        onPointerCancel={() => {
          // The browser took over (e.g. a vertical scroll): settle back.
          drag.current = null;
          springTo(0, 0, 1, 0.4);
        }}
      >
        <div className="pointer-events-none relative">
          <ProductImage product={card} size="large" />
          <span
            ref={loveRef}
            className="absolute left-4 top-4 -rotate-12 rounded-lg border-2 border-rose-600 bg-white/80 px-2 py-0.5 text-lg font-bold text-rose-600 opacity-0 dark:bg-black/60"
          >
            LOVE IT
          </span>
          <span
            ref={nopeRef}
            className="absolute right-4 top-4 rotate-12 rounded-lg border-2 border-zinc-500 bg-white/80 px-2 py-0.5 text-lg font-bold text-zinc-600 opacity-0 dark:bg-black/60 dark:text-zinc-300"
          >
            NOT FOR ME
          </span>
        </div>
        <div className="pointer-events-none min-h-0">
          <p className="text-sm text-zinc-500">{card.category}</p>
          <p className="heading text-xl leading-tight">{card.name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{card.description}</p>
          <p className="mt-1 font-semibold">{formatPrice(card.bestPriceCents)}</p>
        </div>
      </div>
    </div>
  );
}
