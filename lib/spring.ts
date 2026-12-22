// A small spring animator, so swipe cards move like physical objects
// (SKILL.md §3–6) without adding an animation library.
//
// - damping: 1 = settles with no bounce; below 1 = overshoots a little.
//   Use bounce (about 0.8) only after a flick or drag that carried momentum.
// - response: roughly how many seconds it takes to get there. Lower = snappier.
// - It starts from the value and velocity you give it, so an animation can be
//   stopped mid-flight and a new one started from where the card really is.

export type Spring = {
  stop: () => void;
  value: () => number;
  velocity: () => number;
};

export function animateSpring({
  from,
  to,
  velocity = 0,
  damping = 1,
  response = 0.4,
  onUpdate,
  onDone,
}: {
  from: number;
  to: number;
  velocity?: number; // px per second, e.g. the finger's speed at release
  damping?: number;
  response?: number;
  onUpdate: (value: number) => void;
  onDone?: () => void;
}): Spring {
  // Turn Apple-style damping/response into physics: stiffness and friction
  // for a mass of 1.
  const omega = (2 * Math.PI) / response;
  const stiffness = omega * omega;
  const friction = 2 * damping * omega;

  let x = from;
  let v = velocity;
  let last = performance.now();
  let frame = 0;
  let stopped = false;

  const tick = (now: number) => {
    // Small fixed steps keep the simulation stable even if a frame is slow.
    let dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    while (dt > 0) {
      const step = Math.min(dt, 1 / 240);
      const accel = -stiffness * (x - to) - friction * v;
      v += accel * step;
      x += v * step;
      dt -= step;
    }
    // Close enough and slow enough: snap to the target and finish.
    if (Math.abs(x - to) < 0.5 && Math.abs(v) < 10) {
      onUpdate(to);
      onDone?.();
      return;
    }
    onUpdate(x);
    if (!stopped) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frame);
    },
    value: () => x,
    velocity: () => v,
  };
}

// Where a flick would come to rest, like a scroll slowing down (SKILL.md §6).
// Used to decide whether a released card was thrown far enough to count.
export function projectMomentum(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
