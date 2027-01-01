import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { BottomNav } from "@/components/BottomNav";
import { Logo } from "@/components/Logo";
import { Switch } from "@/components/ui/switch";
import { getMyAccess, listAccounts, setAccess } from "@/lib/owner.functions";

export const Route = createFileRoute("/_authenticated/owner")({
  head: () => ({ meta: [{ title: "Full access · ToriKids" }, { name: "robots", content: "noindex" }] }),
  component: OwnerPage,
});

type Account = Awaited<ReturnType<typeof listAccounts>>[number];

function OwnerPage() {
  const qc = useQueryClient();
  const fetchAccess = useServerFn(getMyAccess);
  const fetchAccounts = useServerFn(listAccounts);
  const change = useServerFn(setAccess);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const accessQ = useQuery({ queryKey: ["my-access"], queryFn: () => fetchAccess() });
  const owner = accessQ.data?.owner === true;
  const key = ["owner-accounts", term];
  const accountsQ = useQuery({
    queryKey: key,
    queryFn: () => fetchAccounts({ data: term ? { search: term } : {} }),
    enabled: owner,
  });

  const changeM = useMutation({
    mutationFn: (input: { account: Account; fullAccess: boolean }) =>
      change({ data: { accountId: input.account.id, fullAccess: input.fullAccess } }),
    onMutate: ({ account, fullAccess }) => {
      qc.setQueryData<Account[]>(key, (list) => list?.map((item) => (item.id === account.id ? { ...item, fullAccess } : item)));
    },
    onSuccess: (_result, { account, fullAccess }) => {
      const who = account.name?.trim() || account.email || "This account";
      toast.success(fullAccess ? `${who} now has full access` : `${who} is back on the free plan`);
    },
    onError: () => toast.error("That change was not saved. Please try again."),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["owner-accounts"] });
      void qc.invalidateQueries({ queryKey: ["my-access"] });
    },
  });

  return (
    <div className="relative min-h-screen pb-24">
      <header className="mx-auto max-w-2xl px-6 pt-6">
        <Logo size="sm" />
      </header>
      <main className="mx-auto mt-6 max-w-2xl px-6">
        <h1 className="font-serif text-4xl">Full access</h1>

        {accessQ.isPending ? (
          <div className="mt-6 h-16 animate-pulse rounded-2xl bg-muted" />
        ) : accessQ.isError ? (
          <Problem text="Your account could not be checked." onRetry={() => void accessQ.refetch()} />
        ) : !owner ? (
          <p className="mt-4 text-sm text-muted-foreground">This page is only for the ToriKids owners.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Switch an account on to give it full access with no end date. Switch it off to return it to the free plan.
            </p>
            <label className="mt-6 block text-sm font-semibold" htmlFor="owner-search">
              Find a parent
            </label>
            <input
              id="owner-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or email"
              className="mt-2 w-full rounded-full border border-border bg-input/50 px-4 py-3 text-sm outline-none focus:border-primary"
            />

            {accountsQ.isPending ? (
              <div className="mt-6 space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />
                ))}
              </div>
            ) : accountsQ.isError ? (
              <Problem text="The accounts could not be loaded." onRetry={() => void accountsQ.refetch()} />
            ) : accountsQ.data.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">
                {term ? "No parent matches that search." : "Parent accounts appear here once someone signs up."}
              </p>
            ) : (
              <ul className="mt-6 space-y-3">
                {accountsQ.data.map((account) => {
                  const who = account.name?.trim() || account.email || "Unnamed account";
                  return (
                    <li
                      key={account.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-border bg-card/60 p-4"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{who}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {account.email ?? "No email"} · {account.fullAccess ? "Full access" : "Free"}
                        </div>
                      </div>
                      <Switch
                        aria-label={`Full access for ${who}`}
                        checked={account.fullAccess}
                        onCheckedChange={(fullAccess) => changeM.mutate({ account, fullAccess })}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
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

function Problem({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card/60 p-5">
      <p className="text-sm">{text}</p>
      <button type="button" onClick={onRetry} className="mt-3 rounded-full border border-border px-4 py-2 text-sm font-semibold">
        Try again
      </button>
    </div>
  );
}
