import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { AccessAccount } from "@/lib/api-schemas/torikids";
import { accessRecord, planFor } from "@/lib/plan-limits";

// Checked with the caller's own client. The database policies enforce the same rule on every read and write below.
async function requireOwner(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw error;
  if (data !== true) throw apiError(403, "Only the owner can do this");
}

export const Route = createFileRoute("/api/public/owner-access")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAccessAccounts",
        summary: "Owner only: parent accounts, newest first, with whether each has full access.",
        input: z.object({ search: z.string().trim().max(80).optional() }),
        output: z.object({ accounts: z.array(AccessAccount) }),
        handler: async ({ input, supabase, userId }) => {
          await requireOwner(supabase, userId);
          let query = supabase
            .from("profiles")
            .select("id, email, display_name")
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(100);
          // Letters, digits and the few signs an email or a name holds; the rest would break the filter.
          const term = input.search?.replace(/[^\p{L}\p{N}@._+\- ]/gu, "");
          if (term) query = query.or(`email.ilike.%${term}%,display_name.ilike.%${term}%`);
          const { data: profiles, error } = await query;
          if (error) throw error;

          const ids = profiles.map((profile) => profile.id);
          const { data: subs, error: subError } = ids.length
            ? await supabase.from("subscriptions").select("user_id, plan, status, current_period_end").in("user_id", ids)
            : { data: [], error: null };
          if (subError) throw subError;
          const now = new Date();
          const full = new Set(subs.filter((sub) => planFor(sub, now) === "premium").map((sub) => sub.user_id));

          return {
            accounts: profiles.map((profile) => ({
              id: profile.id,
              email: profile.email,
              name: profile.display_name,
              fullAccess: full.has(profile.id),
            })),
          };
        },
      }),
      apiPost({
        name: "setAccountAccess",
        summary: "Owner only: gives an account full access, or puts it back on the free tier.",
        input: z.object({ accountId: z.uuid(), fullAccess: z.boolean() }),
        output: z.object({ id: z.uuid(), fullAccess: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await requireOwner(supabase, userId);
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", input.accountId)
            .maybeSingle();
          if (profileError) throw profileError;
          if (!profile) throw apiError(404, "Account not found");
          const { error } = await supabase
            .from("subscriptions")
            .upsert(
              { user_id: input.accountId, ...accessRecord(input.fullAccess), updated_at: new Date().toISOString() },
              { onConflict: "user_id" },
            );
          if (error) throw error;
          return { id: input.accountId, fullAccess: input.fullAccess };
        },
      }),
    ),
  },
});
