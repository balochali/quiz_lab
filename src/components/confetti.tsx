import type { CSSProperties } from "react";

export function Confetti() {
  return <span className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, index) => {
    const angle = index * 137.5 * Math.PI / 180;
    const reach = 70 + (index * 37) % 90;
    return <i key={index} style={{ "--x": Math.round(Math.cos(angle) * reach * 1.5) + "px", "--y": Math.round(Math.sin(angle) * reach) + "px", "--turn": index * 71 + "deg" } as CSSProperties} />;
  })}</span>;
}
