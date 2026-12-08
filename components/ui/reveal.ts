import type { CSSProperties } from "react";

/**
 * Inline variables for the `.reveal-up` CSS entrance (see app/globals.css).
 * Use for above-the-fold content: the animation runs from the first paint and does not
 * depend on hydration, which keeps the LCP element visible early.
 */
export function reveal({
  y = 20,
  duration = 1,
  delay = 0,
  ease,
}: {
  /** Initial vertical offset in px (framer `initial.y`) */
  y?: number;
  /** Seconds */
  duration?: number;
  /** Seconds */
  delay?: number;
  /** Cubic-bezier control points; applied to both the fade and the slide */
  ease?: [number, number, number, number];
}): CSSProperties {
  const style: Record<string, string> = {
    "--reveal-y": `${y}px`,
    "--reveal-dur": `${duration}s`,
    "--reveal-delay": `${delay}s`,
  };
  if (ease) {
    const curve = `cubic-bezier(${ease.join(", ")})`;
    style["--reveal-ease-fade"] = curve;
    style["--reveal-ease-rise"] = curve;
  }
  return style as CSSProperties;
}
