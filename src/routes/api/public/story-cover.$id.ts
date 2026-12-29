import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/story-cover/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getStoryCover",
        summary: "A story's cover as a data URL; painted once on first request, then stored. The phone keeps its own copy.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ cover: z.string().nullable() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("stories")
            .select("id, title, hero, setting, moral, status, cover_url")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Story not found");
          if (data.cover_url || data.status !== "ready") return { cover: data.cover_url };

          const { generateCoverDataUrl } = await import("@/lib/stories.server");
          const cover = await generateCoverDataUrl(
            `"${data.title}": ${data.hero} in ${data.setting}, calm bedtime mood. ${data.moral ?? ""}`,
          );
          if (cover) await supabase.from("stories").update({ cover_url: cover }).eq("id", data.id);
          return { cover };
        },
      }),
    ),
  },
});
