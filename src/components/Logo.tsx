export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const textSize = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl";
  const iconSize = size === "lg" ? "h-9 w-9" : size === "sm" ? "h-6 w-6" : "h-8 w-8";
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-full`}
        style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-firefly)" }}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-1/2 w-1/2 text-[var(--ink)]">
          <path
            d="M12 3C7.5 3 4 6.5 4 11c0 3.2 1.8 5.6 4.2 6.8L8 21l4-1.5L16 21l-.2-3.2C18.2 16.6 20 14.2 20 11c0-4.5-3.5-8-8-8Z"
            fill="currentColor"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-serif ${textSize} font-semibold tracking-tight`}>DreamNest</span>
        {size !== "sm" && (
          <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
            Where every child&apos;s story begins
          </span>
        )}
      </div>
    </div>
  );
}
