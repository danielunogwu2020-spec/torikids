import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { STORY_COLUMNS, Story, toStory } from "@/lib/api-schemas/torikids";

export const Route = createFileRoute("/api/public/stories/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getStory",
        input: z.object({ id: z.uuid() }),
        output: Story,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("stories").select(STORY_COLUMNS).eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Story not found");
          await supabase.from("stories").update({ last_read_at: new Date().toISOString() }).eq("id", input.id);
          return toStory(data);
        },
      }),
    ),
  },
});
