import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createChild } from "@/lib/children.functions";
import { useActiveChild } from "@/hooks/useActiveChild";
import { Logo } from "@/components/Logo";
import { Fireflies } from "@/components/Fireflies";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/onboarding")({
  component: Onboarding,
});

const INTEREST_OPTIONS = [
  "animals",
  "space",
  "dinosaurs",
  "princesses",
  "superheroes",
  "ocean",
  "magic",
  "science",
  "music",
  "sports",
  "cooking",
  "art",
];

function Onboarding() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { setActiveChild } = useActiveChild();
  const create = useServerFn(createChild);

  const [name, setName] = useState("");
  const [age, setAge] = useState(5);
  const [interests, setInterests] = useState<string[]>([]);

  const toggle = (i: string) =>
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const mutation = useMutation({
    mutationFn: () => create({ data: { name, age, interests } }),
    onSuccess: (row) => {
      setActiveChild(row.id);
      qc.invalidateQueries({ queryKey: ["children"] });
      toast.success(`${row.name}'s ToriKids is ready ✨`);
      navigate({ to: "/home", replace: true });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="relative min-h-screen">
      <Fireflies count={14} />
      <div className="relative z-10 mx-auto max-w-md px-6 py-10">
        <Logo />
        <div
          className="mt-8 rounded-3xl border border-border/60 bg-card/70 p-7 backdrop-blur-xl"
          style={{ boxShadow: "var(--shadow-book)" }}
        >
          <h1 className="font-serif text-3xl">Parent consent</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You&apos;re setting up a child profile so ToriKids can create age-appropriate stories. A parent or guardian should manage this space.
          </p>

          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return toast.error("Please enter a name");
              mutation.mutate();
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Child&apos;s name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. David"
                className="w-full rounded-full border border-border bg-input/50 px-4 py-2.5 outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Age: <span className="text-primary">{age}</span>
              </label>
              <input
                type="range"
                min={2}
                max={12}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full accent-[var(--primary)]"
              />
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                <span>2</span>
                <span>12</span>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Loves (pick a few)
              </label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggle(i)}
                    className={`rounded-full border px-3 py-1.5 text-xs capitalize transition-colors ${
                      interests.includes(i)
                        ? "border-primary bg-primary/20 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {i}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full rounded-full px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
            >
              {mutation.isPending ? "Preparing stories…" : "Create child profile"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
