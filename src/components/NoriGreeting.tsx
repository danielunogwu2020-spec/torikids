import { useEffect, useState } from "react";
import { X } from "lucide-react";
import nori from "@/assets/nori-flying.png.asset.json";

interface Props {
  childName?: string;
  storageKey?: string;
}

/**
 * Nori — ToriKids' firefly companion — pops in with a welcome
 * message the first time a child opens the app each night.
 */
export function NoriGreeting({ childName, storageKey = "dreamnest.nori.greeted" }: Props) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Show once per calendar day per browser
    const today = new Date().toISOString().slice(0, 10);
    const last = localStorage.getItem(storageKey);
    if (last !== today) {
      const t = setTimeout(() => setShow(true), 400);
      return () => clearTimeout(t);
    }
  }, [storageKey]);

  const dismiss = () => {
    localStorage.setItem(storageKey, new Date().toISOString().slice(0, 10));
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-24 z-40 mx-auto flex max-w-md items-end gap-3 px-4"
      role="dialog"
      aria-label="A message from Nori"
    >
      <div className="relative shrink-0 float-slow">
        <div
          className="absolute inset-0 -m-3 rounded-full opacity-70 blur-2xl"
          style={{ background: "var(--gradient-lantern)" }}
        />
        <img
          src={nori.url}
          alt="Nori the firefly"
          className="relative h-24 w-24 drop-shadow-xl"
        />
      </div>
      <div
        className="relative flex-1 rounded-3xl border border-primary/40 bg-card/90 p-4 backdrop-blur-xl"
        style={{ boxShadow: "var(--shadow-book)" }}
      >
        <button
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Nori says</p>
        <p className="mt-1 font-serif text-base leading-snug">
          Hello{childName ? `, ${childName}` : ", little dreamer"}! <span aria-hidden>🌟</span> I&apos;m Nori.
          I collect magical stories from homes, markets, forests, and moonlit villages. Shall we discover one together tonight?
        </p>
        <button
          onClick={dismiss}
          className="mt-3 rounded-full px-4 py-1.5 text-xs font-semibold text-primary-foreground"
          style={{ background: "var(--gradient-lantern)" }}
        >
          Let&apos;s go ✨
        </button>
      </div>
    </div>
  );
}
