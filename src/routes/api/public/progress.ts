import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ChildProgress } from "@/lib/api-schemas/torikids";

export const Route = createFileRoute("/api/public/progress")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProgress",
        summary: "Reading progress and growth badges for each child in the caller's family.",
        output: z.object({ children: z.array(ChildProgress) }),
        handler: async ({ supabase }) => {
          const { loadProgress } = await import("@/lib/growth.server");
          return { children: await loadProgress(supabase) };
        },
      }),
    ),
  },
});
