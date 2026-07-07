import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { getStory, toggleFavorite } from "@/lib/stories.functions";
import { streamTTS } from "@/lib/streamTTS";
import { Fireflies } from "@/components/Fireflies";
import { Logo } from "@/components/Logo";
import { ChevronLeft, ChevronRight, Heart, Play, Square, BookOpen } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/story/$id")({
  component: StoryPage,
});

interface StoryPageContent {
  text: string;
  scene: string;
}

function StoryPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const fetchStory = useServerFn(getStory);
  const doFav = useServerFn(toggleFavorite);
  const storyQ = useQuery({ queryKey: ["story", id], queryFn: () => fetchStory({ data: { id } }) });
  const [pageIndex, setPageIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const story = storyQ.data;
  const pages = (story?.pages as unknown as StoryPageContent[]) ?? [];
  const current = pages[pageIndex];

  const fav = useMutation({
    mutationFn: (value: boolean) => doFav({ data: { id, value } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["story", id] }),
  });

  const handlePlay = async () => {
    if (playing) {
      abortRef.current?.abort();
      setPlaying(false);
      return;
    }
    if (!current || !story) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPlaying(true);
    try {
      await streamTTS(current.text, story.narrator, ctrl.signal);
    } catch (e) {
      if (!ctrl.signal.aborted) toast.error((e as Error).message);
    } finally {
      if (abortRef.current === ctrl) {
        setPlaying(false);
        abortRef.current = null;
      }
    }
  };

  if (storyQ.isLoading || !story) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-muted-foreground">Opening the book…</div>
      </div>
    );
  }

  if (story.status !== "ready") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <BookOpen className="h-10 w-10 text-primary" />
        <p className="font-serif text-2xl">
          {story.status === "generating" ? "Still weaving…" : "This story couldn't be finished"}
        </p>
        <Link to="/home" className="text-sm text-primary hover:underline">
          Back to home
        </Link>
      </div>
    );
  }

  const isLast = pageIndex === pages.length - 1;

  return (
    <div className="relative min-h-screen pb-10">
      <Fireflies count={10} />

      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-6 pt-6">
        <Link
          to="/home"
          className="flex items-center gap-1 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-sm backdrop-blur"
        >
          <ChevronLeft className="h-4 w-4" /> Home
        </Link>
        <Logo size="sm" />
        <button
          onClick={() => fav.mutate(!story.is_favorite)}
          className="rounded-full border border-border/60 bg-card/60 p-2 backdrop-blur"
          aria-label="Favorite"
        >
          <Heart
            className={`h-4 w-4 ${story.is_favorite ? "fill-accent text-accent" : "text-muted-foreground"}`}
          />
        </button>
      </header>

      <article className="relative z-10 mx-auto mt-8 max-w-2xl px-6">
        <div className="book-open-in">
          <p className="text-xs uppercase tracking-widest text-primary/80">
            Chapter {pageIndex + 1} of {pages.length}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-tight md:text-5xl">{story.title}</h1>

          {/* Cover / scene illustration */}
          {pageIndex === 0 && story.cover_url && (
            <div
              className="mt-6 overflow-hidden rounded-3xl border border-border/60"
              style={{ boxShadow: "var(--shadow-book)" }}
            >
              <img src={story.cover_url} alt={story.title} className="aspect-square w-full object-cover" />
            </div>
          )}

          {/* Story text */}
          <div className="mt-8 rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur md:p-8">
            <p className="font-serif text-xl leading-relaxed md:text-2xl">{current?.text}</p>
          </div>

          {isLast && story.moral && (
            <div className="mt-5 rounded-2xl border border-primary/40 bg-primary/10 p-5">
              <p className="text-xs uppercase tracking-widest text-primary">Tonight&apos;s little truth</p>
              <p className="mt-1 font-serif text-lg italic">{story.moral}</p>
            </div>
          )}

          {/* Controls */}
          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
              disabled={pageIndex === 0}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card disabled:opacity-30"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              onClick={handlePlay}
              className="flex h-14 items-center gap-2 rounded-full px-6 font-semibold text-primary-foreground"
              style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
            >
              {playing ? <Square className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              {playing ? "Stop" : "Read to me"}
            </button>

            <button
              onClick={() => setPageIndex((i) => Math.min(pages.length - 1, i + 1))}
              disabled={pageIndex === pages.length - 1}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card disabled:opacity-30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
