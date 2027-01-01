import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { AccessAccount } from "@/lib/api-schemas/torikids";
import { isOwner, listAccessAccounts, setAccountAccess } from "@/lib/owner-access.server";

async function requireOwner(supabase: SupabaseClient<Database>, userId: string) {
  if (!(await isOwner(supabase, userId))) throw apiError(403, "Only the owner can do this");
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
          return { accounts: await listAccessAccounts(supabase, input.search) };
        },
      }),
      apiPost({
        name: "setAccountAccess",
        summary: "Owner only: gives an account full access, or puts it back on the free tier.",
        input: z.object({ accountId: z.uuid(), fullAccess: z.boolean() }),
        output: z.object({ id: z.uuid(), fullAccess: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await requireOwner(supabase, userId);
          if (!(await setAccountAccess(supabase, input.accountId, input.fullAccess))) throw apiError(404, "Account not found");
          return { id: input.accountId, fullAccess: input.fullAccess };
        },
      }),
    ),
  },
});
