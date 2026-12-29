import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/story-narration/$id")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "narrateStoryPage",
        summary: "One page of a story read aloud in the story's narrator voice, as base64 MP3.",
        input: z.object({ id: z.uuid(), page: z.number().int().min(0).max(40) }),
        output: z.object({ audioBase64: z.string(), mimeType: z.string() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("stories").select("narrator, pages").eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Story not found");
          const page: unknown = Array.isArray(data.pages) ? data.pages[input.page] : undefined;
          const text =
            page && typeof page === "object" && typeof (page as { text?: unknown }).text === "string"
              ? (page as { text: string }).text
              : "";
          if (!text) throw apiError(404, "Page not found");
          const { narrateMp3Base64 } = await import("@/lib/narration.server");
          return { audioBase64: await narrateMp3Base64(text, data.narrator), mimeType: "audio/mpeg" };
        },
      }),
    ),
  },
});
