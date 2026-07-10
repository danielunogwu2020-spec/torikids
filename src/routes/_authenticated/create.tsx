import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { listChildren } from "@/lib/children.functions";
import { generateStory } from "@/lib/stories.functions";
import { useActiveChild } from "@/hooks/useActiveChild";
import { Logo } from "@/components/Logo";
import { Fireflies } from "@/components/Fireflies";
import { BottomNav } from "@/components/BottomNav";
import { ChevronLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";

const searchSchema = z.object({ world: z.string().optional() });

export const Route = createFileRoute("/_authenticated/create")({
  validateSearch: searchSchema,
  component: CreatePage,
});

const HEROES = [
  { emoji: "👦", label: "Me" },
  { emoji: "👧", label: "My sister" },
  { emoji: "👵", label: "Grandma's helper" },
  { emoji: "🥁", label: "Talking drummer" },
  { emoji: "🦁", label: "Lion" },
  { emoji: "🐘", label: "Elephant" },
  { emoji: "🦜", label: "Clever parrot" },
  { emoji: "🦸", label: "Kind superhero" },
  { emoji: "🧺", label: "Market explorer" },
];
const SETTINGS = [
  { emoji: "🏡", label: "Everyday Nigeria" },
  { emoji: "🌳", label: "African folktale forest" },
  { emoji: "🧺", label: "Busy market morning" },
  { emoji: "🌧️", label: "Rainy compound" },
  { emoji: "🌙", label: "Moonlight village" },
  { emoji: "🌊", label: "Lagos lagoon" },
  { emoji: "🚀", label: "African space adventure" },
  { emoji: "🏜️", label: "Harmattan desert path" },
];
const THEMES = [
  { emoji: "🤝", label: "Friendship" },
  { emoji: "💛", label: "Kindness" },
  { emoji: "🙏", label: "Respect" },
  { emoji: "🧘", label: "Patience" },
  { emoji: "🦁", label: "Courage" },
  { emoji: "🤲", label: "Helping others" },
  { emoji: "🗣️", label: "Saying sorry" },
  { emoji: "📚", label: "Learning from elders" },
  { emoji: "✨", label: "Gentle wonder" },
];
const LENGTHS = [3, 5, 10, 15];
const LANGUAGES = [
  { key: "english", emoji: "🇬🇧", label: "English", description: "Warm, natural English with African flavour" },
  { key: "pidgin", emoji: "🇳🇬", label: "Pidgin", description: "Soft Nigerian Pidgin for read-aloud time" },
] as const;
const NARRATORS = [
  { key: "alloy", label: "Warm Storyteller" },
  { key: "shimmer", label: "Gentle Grandma" },
  { key: "onyx", label: "Wise Grandpa" },
];

const WORLD_TO_SETTING: Record<string, string> = {
  moonlight: "Moonlight village",
  "everyday-nigeria": "Everyday Nigeria",
  folktales: "African folktale forest",
  market: "Busy market morning",
  space: "African space adventure",
  ocean: "Lagos lagoon",
  animals: "African folktale forest",
};

function CreatePage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const fetchChildren = useServerFn(listChildren);
  const doGenerate = useServerFn(generateStory);
  const { activeChildId } = useActiveChild();
  const childrenQ = useQuery({ queryKey: ["children"], queryFn: () => fetchChildren() });
  const child = childrenQ.data?.find((c) => c.id === activeChildId) ?? childrenQ.data?.[0];

  const [step, setStep] = useState(1);
  const [hero, setHero] = useState<string | null>(null);
  const [setting, setSetting] = useState<string | null>(null);
  const [theme, setTheme] = useState<string | null>(null);
  const [language, setLanguage] = useState<"english" | "pidgin">("english");
  const [length, setLength] = useState<number>(5);
  const [narrator, setNarrator] = useState<string>("alloy");

  useEffect(() => {
    if (search.world && WORLD_TO_SETTING[search.world]) {
      setSetting(WORLD_TO_SETTING[search.world]);
    }
  }, [search.world]);

  const mutation = useMutation({
    mutationFn: () =>
      doGenerate({
        data: {
          childId: child!.id,
          hero: hero!,
          setting: setting!,
          theme: theme!,
          language,
          lengthMinutes: length,
          narrator,
        },
      }),
    onSuccess: (story) => {
      toast.success("Your story is ready ✨");
      navigate({ to: "/story/$id", params: { id: story.id }, replace: true });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const canNext =
    (step === 1 && hero) ||
    (step === 2 && setting) ||
    (step === 3 && theme) ||
    (step === 4 && language) ||
    (step === 5 && length) ||
    (step === 6 && narrator);

  const stepTitles = [
    "Who is tonight's hero?",
    "Where do we go?",
    "What should the story teach?",
    "Choose the language",
    "How long tonight?",
    "Choose the storyteller",
  ];

  if (mutation.isPending) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-6">
        <Fireflies count={30} />
        <div className="relative z-10 text-center">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full float-slow" style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}>
            <Sparkles className="h-10 w-10 text-primary-foreground" />
          </div>
          <h2 className="font-serif text-3xl">Weaving your story…</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Nori is gathering warm story-light. This takes about 30 seconds.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-24">
      <Fireflies count={12} />
      <header className="relative z-10 mx-auto flex max-w-2xl items-center justify-between px-6 pt-6">
        {step > 1 ? (
          <button
            onClick={() => setStep(step - 1)}
            className="flex items-center gap-1 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-sm backdrop-blur"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
        ) : (
          <Logo size="sm" />
        )}
        <div className="text-xs text-muted-foreground">Step {step} of 6</div>
      </header>

      <div className="relative z-10 mx-auto mt-4 max-w-2xl px-6">
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${(step / 6) * 100}%`,
              background: "var(--gradient-lantern)",
            }}
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-10 max-w-2xl px-6">
        <h1 className="font-serif text-3xl md:text-4xl">{stepTitles[step - 1]}</h1>
        {child && (
          <p className="mt-1 text-sm text-muted-foreground">
            For {child.name}, age {child.age}
          </p>
        )}

        <div className="mt-8">
          {step === 1 && (
            <ChoiceGrid
              items={HEROES.map((h) => ({ ...h, key: h.label }))}
              value={hero}
              onChange={setHero}
            />
          )}
          {step === 2 && (
            <ChoiceGrid
              items={SETTINGS.map((s) => ({ ...s, key: s.label }))}
              value={setting}
              onChange={setSetting}
            />
          )}
          {step === 3 && (
            <ChoiceGrid
              items={THEMES.map((t) => ({ ...t, key: t.label }))}
              value={theme}
              onChange={setTheme}
            />
          )}
          {step === 4 && (
            <div className="space-y-3">
              {LANGUAGES.map((option) => (
                <button
                  key={option.key}
                  onClick={() => setLanguage(option.key)}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${
                    language === option.key
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card/60"
                  }`}
                >
                  <span className="text-3xl" aria-hidden>{option.emoji}</span>
                  <span>
                    <span className="block font-serif text-lg">{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {step === 5 && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {LENGTHS.map((n) => (
                <button
                  key={n}
                  onClick={() => setLength(n)}
                  className={`rounded-2xl border p-6 text-center transition-transform hover:-translate-y-0.5 ${
                    length === n
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card/60"
                  }`}
                >
                  <div className="font-serif text-3xl">{n}</div>
                  <div className="mt-1 text-xs text-muted-foreground">minutes</div>
                </button>
              ))}
            </div>
          )}
          {step === 6 && (
            <div className="space-y-3">
              {NARRATORS.map((n) => (
                <button
                  key={n.key}
                  onClick={() => setNarrator(n.key)}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${
                    narrator === n.key
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card/60"
                  }`}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-2xl"
                    style={{ background: "var(--gradient-lantern)" }}
                  >
                    🎙️
                  </div>
                  <div>
                    <div className="font-serif text-lg">{n.label}</div>
                    <div className="text-xs text-muted-foreground">
              Calm read-aloud voice with background sound controls
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-10 flex justify-end">
          {step < 6 ? (
            <button
              disabled={!canNext}
              onClick={() => setStep(step + 1)}
              className="rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              style={{
                background: "var(--gradient-lantern)",
                boxShadow: canNext ? "var(--shadow-lantern)" : "none",
              }}
            >
              Next
            </button>
          ) : (
            <button
              disabled={!child || !hero || !setting || !theme}
              onClick={() => mutation.mutate()}
              className="rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
            >
              ✨ Generate story
            </button>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}

interface ChoiceItem {
  key: string;
  emoji: string;
  label: string;
}
function ChoiceGrid({
  items,
  value,
  onChange,
}: {
  items: ChoiceItem[];
  value: string | null;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((it) => {
        const active = value === it.label;
        return (
          <button
            key={it.key}
            onClick={() => onChange(it.label)}
            className={`group flex flex-col items-center gap-2 rounded-2xl border p-5 transition-transform hover:-translate-y-1 ${
              active ? "border-primary bg-primary/10" : "border-border bg-card/60"
            }`}
          >
            <span className="text-4xl transition-transform group-hover:scale-110">
              {it.emoji}
            </span>
            <span className="font-serif text-sm">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
