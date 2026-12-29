import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Child, toChild } from "@/lib/api-schemas/torikids";
import { canAddChild } from "@/lib/plan-limits";
import { loadPlanState } from "@/lib/plan.server";

export const Route = createFileRoute("/api/public/children")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listChildren",
        output: z.object({ children: z.array(Child) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("children")
            .select("id, name, age, culture")
            .order("created_at", { ascending: true })
            .order("id", { ascending: true });
          if (error) throw error;
          return { children: data.map(toChild) };
        },
      }),
      apiPost({
        name: "createChild",
        input: z.object({
          name: z.string().trim().min(1).max(40),
          age: z.number().int().min(2).max(12),
          culture: z.string().trim().max(40).optional(),
        }),
        output: Child,
        handler: async ({ input, supabase, userId }) => {
          const state = await loadPlanState(supabase, userId);
          if (!canAddChild(state.plan, state.childProfiles)) {
            throw apiError(402, "Your plan has no room for another child profile");
          }
          const { data, error } = await supabase
            .from("children")
            .insert({ parent_id: userId, name: input.name, age: input.age, culture: input.culture || null })
            .select("id, name, age, culture")
            .single();
          if (error) throw error;
          return toChild(data);
        },
      }),
    ),
  },
});
