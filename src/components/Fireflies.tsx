import { useMemo } from "react";

interface Props {
  count?: number;
  className?: string;
}

export function Fireflies({ count = 14, className = "" }: Props) {
  const flies = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: `${Math.random() * 6}s`,
        duration: `${6 + Math.random() * 6}s`,
        scale: 0.6 + Math.random() * 1.2,
        key: i,
      })),
    [count],
  );
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {flies.map((f) => (
        <span
          key={f.key}
          className="firefly"
          style={{
            left: f.left,
            top: f.top,
            animationDelay: f.delay,
            animationDuration: f.duration,
            transform: `scale(${f.scale})`,
          }}
        />
      ))}
    </div>
  );
}
