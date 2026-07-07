import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listStories } from "@/lib/stories.functions";
import { useActiveChild } from "@/hooks/useActiveChild";
import { Fireflies } from "@/components/Fireflies";
import { Logo } from "@/components/Logo";
import { BottomNav } from "@/components/BottomNav";
import { Heart, BookOpen } from "lucide-react";

export const Route = createFileRoute("/_authenticated/library")({
  component: LibraryPage,
});

function LibraryPage() {
  const fetchStories = useServerFn(listStories);
  const { activeChildId } = useActiveChild();
  const [filter, setFilter] = useState<"all" | "favorites">("all");

  const storiesQ = useQuery({
    queryKey: ["stories", activeChildId],
    queryFn: () => fetchStories({ data: activeChildId ? { childId: activeChildId } : {} }),
  });

  const stories = (storiesQ.data ?? []).filter((s) => s.status === "ready");
  const visible = filter === "favorites" ? stories.filter((s) => s.is_favorite) : stories;

  return (
    <div className="relative min-h-screen pb-24">
      <Fireflies count={10} />
      <header className="relative z-10 mx-auto flex max-w-4xl items-center justify-between px-6 pt-6">
        <Logo size="sm" />
      </header>
      <div className="relative z-10 mx-auto mt-6 max-w-4xl px-6">
        <h1 className="font-serif text-4xl">Your library</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every story you&apos;ve read together.
        </p>

        <div className="mt-6 inline-flex rounded-full border border-border bg-card/60 p-1">
          {(["all", "favorites"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        {storiesQ.isLoading ? (
          <div className="mt-10 text-sm text-muted-foreground">Loading…</div>
        ) : visible.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border/60 p-10 text-center text-sm text-muted-foreground">
            {filter === "favorites"
              ? "No favorites yet. Tap the heart on a story you love."
              : "No stories yet."}
            <div className="mt-4">
              <Link to="/create" className="font-semibold text-primary hover:underline">
                Create one →
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {visible.map((s) => (
              <Link
                key={s.id}
                to="/story/$id"
                params={{ id: s.id }}
                className="group overflow-hidden rounded-2xl border border-border/60 bg-card/60 transition-transform hover:-translate-y-1"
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
                <div className="flex items-start justify-between gap-2 p-3">
                  <h3 className="line-clamp-2 font-serif text-sm">{s.title}</h3>
                  {s.is_favorite && <Heart className="h-3.5 w-3.5 shrink-0 fill-accent text-accent" />}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
