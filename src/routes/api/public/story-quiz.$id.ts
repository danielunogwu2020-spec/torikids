import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { QuizQuestion, StoryCompletion } from "@/lib/api-schemas/torikids";
import { QUIZ_LENGTH } from "@/lib/growth";

export const Route = createFileRoute("/api/public/story-quiz/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getStoryQuiz",
        summary: "The three gentle questions about a story. Empty when they could not be written.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ questions: z.array(QuizQuestion) }),
        handler: async ({ input, supabase }) => {
          const { loadQuiz } = await import("@/lib/growth.server");
          const loaded = await loadQuiz(supabase, input.id);
          if (!loaded) throw apiError(404, "Story not found");
          return { questions: loaded.quiz };
        },
      }),
      apiPost({
        name: "completeStory",
        summary: "Records that the story's child finished it, with the answers they chose.",
        input: z.object({ id: z.uuid(), answers: z.array(z.number().int().min(0).max(2)).max(QUIZ_LENGTH) }),
        output: StoryCompletion,
        handler: async ({ input, supabase, userId }) => {
          const { recordCompletion } = await import("@/lib/growth.server");
          const result = await recordCompletion(supabase, userId, input.id, input.answers);
          if (!result) throw apiError(404, "Story not found");
          return result;
        },
      }),
    ),
  },
});
