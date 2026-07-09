import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { listChildren } from "@/lib/children.functions";
import { listStories } from "@/lib/stories.functions";
import { useActiveChild } from "@/hooks/useActiveChild";
import { Logo } from "@/components/Logo";
import { Fireflies } from "@/components/Fireflies";
import { BottomNav } from "@/components/BottomNav";
import { NoriGreeting } from "@/components/NoriGreeting";
import landscape from "@/assets/home-landscape.jpg";
import { Sparkles, BookOpen, ChevronRight, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/home")({
  component: HomePage,
});

const collections = [
  { slug: "moonlight", title: "Moonlight Stories", accent: "from-indigo-500/40 to-purple-500/20" },
  { slug: "african-heritage", title: "African Heritage", accent: "from-amber-500/40 to-orange-600/20" },
  { slug: "bible-stories", title: "Bible Stories", accent: "from-yellow-500/30 to-amber-600/20" },
  { slug: "space", title: "Space Adventures", accent: "from-violet-500/40 to-fuchsia-500/20" },
  { slug: "ocean", title: "Ocean World", accent: "from-cyan-500/40 to-teal-500/20" },
  { slug: "animals", title: "Animal Kingdom", accent: "from-emerald-500/40 to-lime-500/20" },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Sweet dreams";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function HomePage() {
  const navigate = useNavigate();
  const fetchChildren = useServerFn(listChildren);
  const fetchStories = useServerFn(listStories);
  const { activeChildId, setActiveChild } = useActiveChild();

  const childrenQ = useQuery({ queryKey: ["children"], queryFn: () => fetchChildren() });
  const activeChild =
    childrenQ.data?.find((c) => c.id === activeChildId) ?? childrenQ.data?.[0];

  useEffect(() => {
    if (childrenQ.data && childrenQ.data.length === 0) {
      navigate({ to: "/onboarding", replace: true });
    } else if (childrenQ.data && !activeChildId && childrenQ.data[0]) {
      setActiveChild(childrenQ.data[0].id);
    }
  }, [childrenQ.data, activeChildId, navigate, setActiveChild]);

  const storiesQ = useQuery({
    queryKey: ["stories", activeChild?.id],
    queryFn: () => fetchStories({ data: { childId: activeChild!.id } }),
    enabled: !!activeChild,
  });

  const stories = storiesQ.data ?? [];
  const recent = stories.filter((s) => s.status === "ready").slice(0, 8);
  const continueReading = recent[0];

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setActiveChild(null);
    navigate({ to: "/", replace: true });
  };

  return (
    <div className="relative min-h-screen pb-24">
      {/* Illustrated header */}
      <div className="relative h-72 overflow-hidden md:h-96">
        <img
          src={landscape}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[oklch(0.17_0.055_275)]" />
        <Fireflies count={18} />
        <div className="relative z-10 mx-auto flex max-w-4xl items-start justify-between px-6 pt-6">
          <Logo />
          <div className="flex items-center gap-2">
            {childrenQ.data && childrenQ.data.length > 1 && (
              <select
                value={activeChild?.id ?? ""}
                onChange={(e) => setActiveChild(e.target.value)}
                className="rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-xs backdrop-blur"
              >
                {childrenQ.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={handleSignOut}
              className="rounded-full border border-border/60 bg-card/60 p-2 backdrop-blur"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Greeting */}
      <div className="relative z-10 -mt-24 px-6 md:-mt-28">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm uppercase tracking-widest text-primary/80">
            {greeting()}
            {activeChild ? `, ${activeChild.name}` : ""}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-tight md:text-5xl">
            Ready for tonight&apos;s adventure?
          </h1>

          <Link
            to="/create"
            className="mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
            style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
          >
            <Sparkles className="h-4 w-4" /> Create tonight&apos;s story
          </Link>
        </div>
      </div>

      {/* Continue reading */}
      {continueReading && (
        <section className="mx-auto mt-12 max-w-4xl px-6">
          <h2 className="mb-3 font-serif text-xl text-muted-foreground">Continue reading</h2>
          <Link
            to="/story/$id"
            params={{ id: continueReading.id }}
            className="group flex gap-4 overflow-hidden rounded-3xl border border-border/60 bg-card/70 p-4 backdrop-blur transition-transform hover:-translate-y-0.5"
            style={{ boxShadow: "var(--shadow-book)" }}
          >
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-muted">
              {continueReading.cover_url && (
                <img src={continueReading.cover_url} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center">
              <p className="text-xs uppercase tracking-widest text-primary/80">Last story</p>
              <h3 className="mt-0.5 font-serif text-xl">{continueReading.title}</h3>
              <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                {continueReading.hero} · {continueReading.setting}
              </p>
            </div>
            <ChevronRight className="h-6 w-6 self-center text-muted-foreground group-hover:text-primary" />
          </Link>
        </section>
      )}

      {/* Recent stories */}
      <section className="mx-auto mt-10 max-w-4xl px-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-serif text-xl text-muted-foreground">Recent stories</h2>
          <Link to="/library" className="text-xs text-primary hover:underline">
            View all
          </Link>
        </div>
        {storiesQ.isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
            No stories yet. Create your first one — it takes about 30 seconds. ✨
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {recent.map((s) => (
              <Link
                key={s.id}
                to="/story/$id"
                params={{ id: s.id }}
                className="group overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur transition-transform hover:-translate-y-1"
                style={{ boxShadow: "var(--shadow-book)" }}
              >
                <div className="aspect-square overflow-hidden bg-muted">
                  {s.cover_url ? (
                    <img
                      src={s.cover_url}
                      alt=""
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <BookOpen className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="line-clamp-2 font-serif text-sm">{s.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Collections */}
      <section className="mx-auto mt-12 max-w-4xl px-6">
        <h2 className="mb-3 font-serif text-xl text-muted-foreground">Story worlds</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {collections.map((c) => (
            <Link
              key={c.slug}
              to="/create"
              search={{ world: c.slug }}
              className={`relative flex h-24 items-end overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br ${c.accent} p-4 transition-transform hover:-translate-y-0.5`}
            >
              <span className="font-serif text-base">{c.title}</span>
              <ChevronRight className="absolute right-3 top-3 h-4 w-4 opacity-60" />
            </Link>
          ))}
        </div>
      </section>

      <NoriGreeting childName={activeChild?.name} />
      <BottomNav />
    </div>
  );
}
