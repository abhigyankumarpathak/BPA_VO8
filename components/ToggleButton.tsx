"use client";

import { useState } from "react";

// An on/off button (Save, Mark as bought, price alert...). In Stage 2 it only
// remembers its state on this page; later stages save it to Convex.
export function ToggleButton({
  off,
  on,
  initiallyOn = false,
}: {
  off: string;
  on: string;
  initiallyOn?: boolean;
}) {
  const [isOn, setIsOn] = useState(initiallyOn);
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={() => setIsOn(!isOn)}
      className={isOn ? "btn-primary" : "btn-secondary"}
    >
      {isOn ? on : off}
    </button>
  );
}
