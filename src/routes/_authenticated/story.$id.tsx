import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { getStory, toggleFavorite } from "@/lib/stories.functions";
import { audioEngine, speak, type SpeakController } from "@/lib/audioEngine";
import { Fireflies } from "@/components/Fireflies";
import { Logo } from "@/components/Logo";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Play,
  Square,
  BookOpen,
  Volume2,
  VolumeX,
  Waves,
  Moon,
  Download,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";

export const Route = createFileRoute("/_authenticated/story/$id")({
  component: StoryPage,
});

interface StoryPageContent {
  text: string;
  scene: string;
}
interface StoryActivity {
  title: string;
  description: string;
}

const SLEEP_OPTIONS = [
  { label: "Off", minutes: 0 },
  { label: "5m", minutes: 5 },
  { label: "10m", minutes: 10 },
  { label: "20m", minutes: 20 },
];

function StoryPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const fetchStory = useServerFn(getStory);
  const doFav = useServerFn(toggleFavorite);
  const storyQ = useQuery({ queryKey: ["story", id], queryFn: () => fetchStory({ data: { id } }) });

  const [pageIndex, setPageIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [narratorVol, setNarratorVol] = useState(0.9);
  const [ambientVol, setAmbientVol] = useState(0.35);
  const [ambientOn, setAmbientOn] = useState(true);
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const speakRef = useRef<SpeakController | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const story = storyQ.data;
  const pages = (story?.pages as unknown as StoryPageContent[]) ?? [];
  const activities = (story?.activities as unknown as StoryActivity[]) ?? [];
  const current = pages[pageIndex];

  const fav = useMutation({
    mutationFn: (value: boolean) => doFav({ data: { id, value } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["story", id] }),
  });

  // Live volume + ambient
  useEffect(() => {
    audioEngine.setNarratorVolume(narratorVol);
  }, [narratorVol]);
  useEffect(() => {
    audioEngine.setAmbientVolume(ambientOn ? ambientVol : 0);
  }, [ambientVol, ambientOn]);

  // Start ambient when story loads & user has begun interacting
  const startAmbient = async () => {
    await audioEngine.unlock();
    audioEngine.setAmbientVolume(ambientOn ? ambientVol : 0);
    audioEngine.startAmbient(story?.ambient_kind ?? story?.setting);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      speakRef.current?.stop();
      audioEngine.stopAmbient(0.6);
      audioEngine.resetMaster();
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, []);

  // Sleep timer
  useEffect(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    audioEngine.resetMaster();
    if (sleepMin <= 0) {
      setSleepEndsAt(null);
      return;
    }
    const totalMs = sleepMin * 60 * 1000;
    setSleepEndsAt(Date.now() + totalMs);
    // Fade the last 20 seconds to silence
    const fadeStart = Math.max(totalMs - 20_000, 1000);
    const fadeT = setTimeout(() => audioEngine.fadeOutAll(20), fadeStart);
    const endT = setTimeout(() => {
      speakRef.current?.stop();
      audioEngine.stopAmbient(2);
      setPlaying(false);
      setSleepMin(0);
      setSleepEndsAt(null);
      toast("Sweet dreams 🌙", { description: "The story has drifted off to sleep." });
    }, totalMs);
    sleepTimerRef.current = endT;
    return () => {
      clearTimeout(fadeT);
      clearTimeout(endT);
    };
  }, [sleepMin]);

  const handlePlay = async () => {
    if (playing) {
      speakRef.current?.stop();
      setPlaying(false);
      return;
    }
    if (!current || !story) return;
    await startAmbient();
    setPlaying(true);
    const ctrl = speak(current.text, story.narrator);
    speakRef.current = ctrl;
    try {
      await ctrl.promise;
    } catch (e) {
      if (!(e as Error).message?.toLowerCase().includes("abort"))
        toast.error((e as Error).message);
    } finally {
      if (speakRef.current === ctrl) {
        setPlaying(false);
        speakRef.current = null;
      }
    }
  };

  // Toggle ambient without needing playback
  const toggleAmbient = async () => {
    const next = !ambientOn;
    setAmbientOn(next);
    if (next) {
      await startAmbient();
    } else {
      audioEngine.setAmbientVolume(0);
    }
  };

  const goToPage = (i: number) => {
    setPageIndex(i);
    if (playing) {
      speakRef.current?.stop();
      setPlaying(false);
    }
  };

  const handleDownload = async () => {
    if (!story) return;
    setDownloading(true);
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const W = doc.internal.pageSize.getWidth();
      const H = doc.internal.pageSize.getHeight();
      const M = 56;

      // Cover
      doc.setFillColor(26, 20, 53);
      doc.rect(0, 0, W, H, "F");
      if (story.cover_url) {
        try {
          const img = await fetch(story.cover_url).then((r) => r.blob());
          const dataUrl = await new Promise<string>((res) => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result as string);
            fr.readAsDataURL(img);
          });
          const size = W - M * 2;
          doc.addImage(dataUrl, "JPEG", M, M + 30, size, size, undefined, "FAST");
        } catch {
          /* ignore */
        }
      }
      doc.setTextColor(250, 240, 210);
      doc.setFont("times", "bold");
      doc.setFontSize(28);
      const titleY = story.cover_url ? H - 120 : H / 2;
      doc.text(story.title || "Tonight's Story", W / 2, titleY, { align: "center", maxWidth: W - M * 2 });
      doc.setFont("times", "italic");
      doc.setFontSize(12);
      doc.text("A DreamNest bedtime story", W / 2, titleY + 28, { align: "center" });

      // Story pages
      doc.setFont("times", "normal");
      doc.setFontSize(14);
      pages.forEach((p, i) => {
        doc.addPage();
        doc.setFillColor(252, 246, 232);
        doc.rect(0, 0, W, H, "F");
        doc.setTextColor(40, 30, 60);
        doc.setFont("times", "bold");
        doc.setFontSize(11);
        doc.text(`Chapter ${i + 1}`, M, M);
        doc.setFont("times", "normal");
        doc.setFontSize(15);
        const lines = doc.splitTextToSize(p.text, W - M * 2);
        doc.text(lines, M, M + 30);
      });

      // Moral + activities
      doc.addPage();
      doc.setFillColor(252, 246, 232);
      doc.rect(0, 0, W, H, "F");
      doc.setTextColor(40, 30, 60);
      doc.setFont("times", "bold");
      doc.setFontSize(18);
      doc.text("Tonight's little truth", M, M);
      doc.setFont("times", "italic");
      doc.setFontSize(14);
      doc.text(doc.splitTextToSize(story.moral || "", W - M * 2), M, M + 28);

      if (activities.length) {
        doc.setFont("times", "bold");
        doc.setFontSize(18);
        doc.text("Try this together", M, M + 100);
        doc.setFontSize(12);
        let y = M + 130;
        activities.forEach((a, i) => {
          doc.setFont("times", "bold");
          doc.text(`${i + 1}. ${a.title}`, M, y);
          y += 18;
          doc.setFont("times", "normal");
          const lines = doc.splitTextToSize(a.description, W - M * 2 - 12);
          doc.text(lines, M + 12, y);
          y += lines.length * 16 + 12;
        });
      }
      const safe = (story.title || "dreamnest-story").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      doc.save(`${safe}.pdf`);
    } catch (e) {
      toast.error("Couldn't create PDF: " + (e as Error).message);
    } finally {
      setDownloading(false);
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
  const sleepRemaining =
    sleepEndsAt != null ? Math.max(0, Math.ceil((sleepEndsAt - Date.now()) / 60000)) : 0;

  return (
    <div className="relative min-h-screen pb-28">
      <Fireflies count={10} />

      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-6 pt-6">
        <Link
          to="/home"
          className="flex items-center gap-1 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-sm backdrop-blur"
        >
          <ChevronLeft className="h-4 w-4" /> Home
        </Link>
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="rounded-full border border-border/60 bg-card/60 p-2 backdrop-blur disabled:opacity-50"
            aria-label="Download PDF"
            title="Download as PDF"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={() => fav.mutate(!story.is_favorite)}
            className="rounded-full border border-border/60 bg-card/60 p-2 backdrop-blur"
            aria-label="Favorite"
          >
            <Heart
              className={`h-4 w-4 ${story.is_favorite ? "fill-accent text-accent" : "text-muted-foreground"}`}
            />
          </button>
        </div>
      </header>

      <article className="relative z-10 mx-auto mt-8 max-w-2xl px-6">
        <div className="book-open-in">
          <p className="text-xs uppercase tracking-widest text-primary/80">
            Chapter {pageIndex + 1} of {pages.length}
          </p>
          <h1 className="mt-1 font-serif text-4xl leading-tight md:text-5xl">{story.title}</h1>

          {pageIndex === 0 && story.cover_url && (
            <div
              className="mt-6 overflow-hidden rounded-3xl border border-border/60"
              style={{ boxShadow: "var(--shadow-book)" }}
            >
              <img src={story.cover_url} alt={story.title} className="aspect-square w-full object-cover" />
            </div>
          )}

          <div className="mt-8 rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur md:p-8">
            <p className="font-serif text-xl leading-relaxed md:text-2xl">{current?.text}</p>
          </div>

          {isLast && story.moral && (
            <div className="mt-5 rounded-2xl border border-primary/40 bg-primary/10 p-5">
              <p className="text-xs uppercase tracking-widest text-primary">Tonight&apos;s little truth</p>
              <p className="mt-1 font-serif text-lg italic">{story.moral}</p>
            </div>
          )}

          {isLast && activities.length > 0 && (
            <div className="mt-5 rounded-2xl border border-accent/40 bg-accent/10 p-5">
              <div className="flex items-center gap-2 text-accent-foreground">
                <Sparkles className="h-4 w-4" />
                <p className="text-xs font-semibold uppercase tracking-widest">
                  Try this together
                </p>
              </div>
              <ul className="mt-3 space-y-3">
                {activities.map((a, i) => (
                  <li key={i}>
                    <p className="font-serif text-lg">{a.title}</p>
                    <p className="text-sm text-muted-foreground">{a.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              onClick={() => goToPage(Math.max(0, pageIndex - 1))}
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
              onClick={() => goToPage(Math.min(pages.length - 1, pageIndex + 1))}
              disabled={pageIndex === pages.length - 1}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card disabled:opacity-30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </article>

      {/* Audio + sleep controls */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-2xl border-t border-border/60 bg-card/85 px-5 py-3 backdrop-blur-xl"
        style={{ boxShadow: "0 -8px 30px -12px oklch(0.08 0.04 275 / 0.6)" }}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* Narrator volume */}
          <label className="flex min-w-[160px] flex-1 items-center gap-2 text-xs text-muted-foreground">
            <Volume2 className="h-4 w-4 text-primary" />
            <span className="sr-only">Narrator volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={narratorVol}
              onChange={(e) => setNarratorVol(Number(e.target.value))}
              className="dream-slider flex-1"
              aria-label="Narrator volume"
            />
          </label>

          {/* Ambient volume + toggle */}
          <label className="flex min-w-[160px] flex-1 items-center gap-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={toggleAmbient}
              className="rounded-full p-1 hover:bg-muted"
              aria-label={ambientOn ? "Mute background sound" : "Unmute background sound"}
            >
              {ambientOn ? (
                <Waves className="h-4 w-4 text-accent" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.02}
              value={ambientVol}
              disabled={!ambientOn}
              onChange={(e) => setAmbientVol(Number(e.target.value))}
              className="dream-slider flex-1 disabled:opacity-40"
              aria-label="Background sound volume"
            />
          </label>

          {/* Sleep timer */}
          <div className="flex items-center gap-1 rounded-full border border-border/60 bg-background/40 p-1">
            <Moon className="ml-1 h-3.5 w-3.5 text-primary" />
            {SLEEP_OPTIONS.map((opt) => (
              <button
                key={opt.minutes}
                onClick={() => setSleepMin(opt.minutes)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  sleepMin === opt.minutes
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {sleepMin > 0 && sleepRemaining > 0 && (
          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            Sleep timer: fading to quiet in ~{sleepRemaining}m
          </p>
        )}
      </div>
    </div>
  );
}
