import noriAsset from "@/assets/nori-flying.png.asset.json";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const textSize = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl";
  const iconSize = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-full`}
        style={{ boxShadow: "var(--shadow-firefly)" }}
        aria-hidden
      >
        <img src={noriAsset.url} alt="" className="h-full w-full object-contain drop-shadow" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-serif ${textSize} font-semibold tracking-tight`}>ToriKids</span>
        {size !== "sm" && (
          <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
            African bedtime stories with heart
          </span>
        )}
      </div>
    </div>
  );
}
