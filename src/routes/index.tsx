import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Fireflies } from "@/components/Fireflies";
import authHero from "@/assets/auth-hero.jpg";
import landscape from "@/assets/home-landscape.jpg";
import { Sparkles, Moon, BookOpen, Heart } from "lucide-react";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/home" });
  },
  component: Landing,
});

function Landing() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Fireflies count={22} />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 pt-6">
        <Logo />
        <Link
          to="/auth"
          className="rounded-full border border-border/60 bg-card/60 px-4 py-2 text-sm font-semibold backdrop-blur transition-colors hover:bg-card"
        >
          Sign in
        </Link>
      </header>

      <section className="relative z-10 mx-auto grid max-w-6xl gap-10 px-6 pt-14 md:grid-cols-2 md:items-center md:pt-20">
        <div className={ready ? "book-open-in" : "opacity-0"}>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Bedtime magic
          </p>
          <h1 className="font-serif text-5xl leading-[1.05] font-semibold md:text-6xl">
            Where every
            <br />
            child&apos;s story
            <br />
            <span className="text-primary italic">begins.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            ToriKids turns bedtime into warm African-first stories. Your child chooses the hero,
            the place, the lesson — and a gentle story appears, ready to be read together.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
            >
              Enter ToriKids
            </Link>
            <a
              href="#how"
              className="rounded-full border border-border bg-card/50 px-6 py-3 text-sm font-semibold backdrop-blur"
            >
              How it works
            </a>
          </div>
          <div className="mt-8 flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Moon className="h-4 w-4 text-primary" /> Safe, age-appropriate
            </div>
            <div className="flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-accent" /> Made with love
            </div>
          </div>
        </div>

        <div className="relative">
          <div
            className="lantern-glow relative overflow-hidden rounded-[2.5rem]"
            style={{ boxShadow: "var(--shadow-book)" }}
          >
            <img
              src={authHero}
              alt="A magical glowing storybook opening at night with fireflies"
              width={1408}
              height={1600}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[oklch(0.13_0.05_275)] to-transparent p-6">
              <p className="font-serif text-lg italic text-moon">
                &ldquo;Once upon a moonlit tree, a story was waiting just for you…&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="relative z-10 mx-auto max-w-6xl px-6 py-24">
        <h2 className="mb-10 font-serif text-3xl md:text-4xl">Bedtime, reimagined.</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: "Build the story",
              body: "Pick a hero, a place, a lesson, and a language. Six gentle taps and it&apos;s tonight&apos;s story.",
            },
            {
              icon: BookOpen,
              title: "Read together",
              body: "A warm illustrated storybook — with narration, soft background sound, and discussion questions.",
            },
            {
              icon: Moon,
              title: "Drift to sleep",
              body: "Every story ends calm and drowsy. Perfect for the last minutes of the day.",
            },
          ].map((c) => (
            <div
              key={c.title}
              className="rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur"
            >
              <c.icon className="mb-4 h-8 w-8 text-primary" />
              <h3 className="font-serif text-xl">{c.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground" dangerouslySetInnerHTML={{ __html: c.body }} />
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div
          className="relative overflow-hidden rounded-[2rem] border border-border/60"
          style={{ boxShadow: "var(--shadow-book)" }}
        >
          <img
            src={landscape}
            alt="A glowing tree with lanterns under a full moon"
            className="h-72 w-full object-cover md:h-96"
            loading="lazy"
          />
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[oklch(0.13_0.05_275)] via-transparent to-transparent p-8 md:p-12">
            <div>
              <h3 className="font-serif text-3xl md:text-4xl">Enter another world.</h3>
              <p className="mt-2 max-w-xl text-muted-foreground">
                Children don&apos;t just read ToriKids — they enter a story with heart.
              </p>
              <Link
                to="/auth"
                className="mt-5 inline-block rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground"
                style={{ background: "var(--gradient-lantern)" }}
              >
                Begin tonight&apos;s adventure
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-border/40 py-8 text-center text-xs text-muted-foreground">
        ToriKids · African bedtime stories with heart
      </footer>
    </div>
  );
}
