import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ExternalLink, Phone } from "lucide-react";

import { BottomNav } from "@/components/BottomNav";
import { Fireflies } from "@/components/Fireflies";
import { Logo } from "@/components/Logo";
import { getMyAccess } from "@/lib/owner.functions";
import { PAY_HELP, PREMIUM_BENEFITS, PREMIUM_PLANS } from "@/lib/premium-info";

export const Route = createFileRoute("/_authenticated/premium")({
  head: () => ({
    meta: [
      { title: "ToriKids Premium" },
      { name: "description", content: "More bedtime stories, more child profiles and stories in your own voice with ToriKids Premium." },
      { property: "og:title", content: "ToriKids Premium" },
      { property: "og:description", content: "More bedtime stories, more child profiles and stories in your own voice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PremiumPage,
});

function PremiumPage() {
  const fetchAccess = useServerFn(getMyAccess);
  const accessQ = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess() });
  const [choice, setChoice] = useState<(typeof PREMIUM_PLANS)[number]["key"]>("annual");
  const [payHelp, setPayHelp] = useState(false);
  const premium = accessQ.data?.premium === true;
  const chosen = PREMIUM_PLANS.find((plan) => plan.key === choice) ?? PREMIUM_PLANS[0];

  return (
    <div className="relative min-h-screen pb-24">
      <Fireflies count={10} />
      <header className="relative z-10 mx-auto max-w-xl px-6 pt-6">
        <Logo size="sm" />
      </header>

      <main className="relative z-10 mx-auto mt-6 max-w-xl px-6">
        <h1 className="font-serif text-4xl">{premium ? "You're on Premium" : "More stories, in your voice"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {premium ? "Everything below is already yours." : "ToriKids Premium grows with your family."}
        </p>

        <ul className="mt-6 space-y-3">
          {PREMIUM_BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-center gap-3">
              <Check className="h-5 w-5 shrink-0 text-primary" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        {premium ? null : (
          <>
            <div role="radiogroup" aria-label="Plan" className="mt-8 space-y-3">
              {PREMIUM_PLANS.map((plan) => {
                const selected = plan.key === choice;
                return (
                  <button
                    key={plan.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setChoice(plan.key)}
                    className={`flex w-full items-center justify-between gap-4 rounded-2xl border-2 p-4 text-left transition-colors ${
                      selected ? "border-primary bg-primary/10" : "border-border bg-card/60"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{plan.label}</span>
                      <span className="block text-xs text-muted-foreground">{plan.note}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-serif text-2xl">{plan.price}</span>
                      <span className="block text-xs text-muted-foreground">{plan.per}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Free stays free: 1 child profile, 3 stories and standard narration.</p>

            {payHelp ? (
              <div role="status" className="mt-6 rounded-2xl border border-border bg-card/70 p-5">
                <p className="font-semibold">
                  Contact {PAY_HELP.contactName} on {PAY_HELP.phoneLabel}. Or pay using this link{" "}
                  <a href={PAY_HELP.payUrl} target="_blank" rel="noreferrer" className="break-all text-primary underline">
                    {PAY_HELP.payUrl}
                  </a>
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <a
                    href={PAY_HELP.phoneUrl}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-secondary px-4 text-sm font-semibold"
                  >
                    <Phone className="h-4 w-4" /> Call {PAY_HELP.contactName}
                  </a>
                  <a
                    href={PAY_HELP.payUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-secondary px-4 text-sm font-semibold"
                  >
                    <ExternalLink className="h-4 w-4" /> Open pay link
                  </a>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setPayHelp(true)}
              className="mt-6 w-full rounded-full px-6 py-3 font-semibold text-primary-foreground"
              style={{ background: "var(--gradient-lantern)" }}
            >
              Continue with {chosen.label}
            </button>
          </>
        )}

        <div className="mt-6 text-center">
          <Link to="/family" className="text-xs text-primary hover:underline">
            ← Back to family
          </Link>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
