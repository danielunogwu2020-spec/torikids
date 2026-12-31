import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers } from "@/lib/api-route";
import { Account } from "@/lib/api-schemas/torikids";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { loadPlanState } from "@/lib/plan.server";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAccount",
        summary: "The signed-in parent's plan and how much of it is used.",
        output: Account,
        handler: async ({ supabase, userId }) => {
          const state = await loadPlanState(supabase, userId);
          const limits = PLAN_LIMITS[state.plan];
          const { data } = await supabase.from("profiles").select("email").eq("id", userId).maybeSingle();
          const { data: owner } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          return {
            email: data?.email ?? null,
            premium: state.plan === "premium",
            billingInterval: state.billingInterval,
            renewsAt: state.renewsAt ? new Date(state.renewsAt).toISOString() : null,
            childProfiles: state.childProfiles,
            childProfileLimit: limits.childProfiles,
            storiesUsed: state.storiesUsed,
            storyLimit: limits.stories,
            storyLimitMonthly: limits.storiesPerMonth,
            owner: owner === true,
          };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        summary: "Deletes the parent's account with every child profile and story.",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ userId }) => {
          // Privileged: removing the sign-in itself. Every delete is scoped to the verified caller.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const stories = await supabaseAdmin.from("stories").delete().eq("parent_id", userId);
          if (stories.error) throw stories.error;
          const children = await supabaseAdmin.from("children").delete().eq("parent_id", userId);
          if (children.error) throw children.error;
          const subscription = await supabaseAdmin.from("subscriptions").delete().eq("user_id", userId);
          if (subscription.error) throw subscription.error;
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) throw removed.error;
          return { ok: true };
        },
      }),
    ),
  },
});
