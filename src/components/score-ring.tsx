import type { CSSProperties } from "react";

export function ScoreRing({ percent, label }: { percent: number | null; label: string }) {
  const value = percent === null ? 0 : Math.max(0, Math.min(100, percent));
  const tone = percent === null ? "none" : value >= 75 ? "high" : value >= 50 ? "mid" : "low";
  return <span className={"score-ring score-ring-" + tone} role="img" aria-label={label + ": " + (percent === null ? "no marks yet" : value + "%")} style={{ "--score": value } as CSSProperties}><strong>{percent === null ? "–" : value + "%"}</strong></span>;
}
