import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/children/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteChild",
        summary: "Deletes a child profile and that child's stories.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const stories = await supabase.from("stories").delete().eq("child_id", input.id);
          if (stories.error) throw stories.error;
          const { error } = await supabase.from("children").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
