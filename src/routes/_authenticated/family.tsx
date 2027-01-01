import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listChildren, createChild, deleteChild } from "@/lib/children.functions";
import { useActiveChild } from "@/hooks/useActiveChild";
import { Fireflies } from "@/components/Fireflies";
import { Logo } from "@/components/Logo";
import { BottomNav } from "@/components/BottomNav";
import { Plus, Trash2, Check, LogOut, Star, KeyRound, ChevronRight } from "lucide-react";
import { getMyAccess } from "@/lib/owner.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/family")({
  component: FamilyPage,
});

function FamilyPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchChildren = useServerFn(listChildren);
  const doCreate = useServerFn(createChild);
  const doDelete = useServerFn(deleteChild);
  const { activeChildId, setActiveChild } = useActiveChild();

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [age, setAge] = useState(5);
  const [gatePassed, setGatePassed] = useState(false);
  const [gateAnswer, setGateAnswer] = useState("");

  const childrenQ = useQuery({ queryKey: ["children"], queryFn: () => fetchChildren() });
  const fetchAccess = useServerFn(getMyAccess);
  const accessQ = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess() });

  const createM = useMutation({
    mutationFn: () => doCreate({ data: { name, age, interests: [] } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["children"] });
      setAdding(false);
      setName("");
      toast.success("Child added");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const deleteM = useMutation({
    mutationFn: (id: string) => doDelete({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["children"] }),
  });

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setActiveChild(null);
    navigate({ to: "/", replace: true });
  };

  return (
    <div className="relative min-h-screen pb-24">
      <Fireflies count={10} />
      <header className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-6 pt-6">
        <Logo size="sm" />
        <button
          onClick={handleSignOut}
          className="flex items-center gap-1 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-xs backdrop-blur"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </header>

      <div className="relative z-10 mx-auto mt-6 max-w-3xl px-6">
        <h1 className="font-serif text-4xl">Family</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage the children in your ToriKids family.</p>

        {!gatePassed ? (
          <div className="mt-8 rounded-2xl border border-border/60 bg-card/60 p-5">
            <p className="font-serif text-lg">Parent check</p>
            <p className="mt-1 text-sm text-muted-foreground">To manage profiles, please answer: 7 + 5 = ?</p>
            <div className="mt-4 flex gap-2">
              <input
                value={gateAnswer}
                onChange={(e) => setGateAnswer(e.target.value)}
                inputMode="numeric"
                className="w-28 rounded-full border border-border bg-input/50 px-4 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                onClick={() => (gateAnswer.trim() === "12" ? setGatePassed(true) : toast.error("Try again"))}
                className="rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground"
                style={{ background: "var(--gradient-lantern)" }}
              >
                Continue
              </button>
            </div>
          </div>
        ) : (
          <>

        <div className="mt-8 space-y-3">
          {(childrenQ.data ?? []).map((c) => {
            const active = c.id === activeChildId;
            return (
              <div
                key={c.id}
                className={`flex items-center gap-4 rounded-2xl border p-4 transition-colors ${
                  active ? "border-primary bg-primary/10" : "border-border bg-card/60"
                }`}
              >
                <button
                  onClick={() => setActiveChild(c.id)}
                  className="flex flex-1 items-center gap-4 text-left"
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full font-serif text-xl text-primary-foreground"
                    style={{ background: "var(--gradient-lantern)" }}
                  >
                    {c.name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="font-serif text-lg">{c.name}</div>
                    <div className="text-xs text-muted-foreground">Age {c.age}</div>
                  </div>
                </button>
                {active && <Check className="h-5 w-5 text-primary" />}
                <button
                  onClick={() => {
                    if (confirm(`Remove ${c.name}?`)) deleteM.mutate(c.id);
                  }}
                  className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}

          {adding ? (
            <div className="rounded-2xl border border-border bg-card/60 p-4">
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Child's name"
                  className="rounded-full border border-border bg-input/50 px-4 py-2 text-sm outline-none focus:border-primary"
                />
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Age</span>
                  <input
                    type="number"
                    min={2}
                    max={14}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-20 rounded-full border border-border bg-input/50 px-3 py-2 outline-none focus:border-primary"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => name.trim() && createM.mutate()}
                    disabled={createM.isPending}
                    className="flex-1 rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
                    style={{ background: "var(--gradient-lantern)" }}
                  >
                    Add
                  </button>
                  <button
                    onClick={() => setAdding(false)}
                    className="rounded-full border border-border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border/60 bg-transparent p-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Plus className="h-4 w-4" /> Add another child
            </button>
          )}
        </div>

        <div className="mt-10 rounded-2xl border border-border/60 bg-card/50 p-5 text-sm text-muted-foreground">
          <p className="font-serif text-base text-foreground">A note from ToriKids</p>
          <p className="mt-1">
            Every story is filtered for safety, calibrated to your child&apos;s age, and shaped to
            end calmly for bedtime. You&apos;re their partner here — ToriKids just helps.
          </p>
        </div>
          </>
        )}

        <div className="mt-6 space-y-3">
          <Link
            to="/premium"
            className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 p-4 transition-colors hover:border-primary"
          >
            <Star className="h-5 w-5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{accessQ.data?.premium ? "ToriKids Premium" : "ToriKids Free"}</span>
              <span className="block text-xs text-muted-foreground">See your plan</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
          {accessQ.data?.owner ? (
            <Link
              to="/owner"
              className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 p-4 transition-colors hover:border-primary"
            >
              <KeyRound className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Owner tools</span>
                <span className="block text-xs text-muted-foreground">Give or remove full access</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          ) : null}
        </div>

        <div className="mt-6 text-center">
          <Link to="/home" className="text-xs text-primary hover:underline">
            ← Back to home
          </Link>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
