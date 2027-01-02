import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { QUIZ_LENGTH } from "./growth";
import { loadProgress, loadQuiz, recordCompletion } from "./growth.server";

/** The three gentle questions for a story. */
export const getStoryQuiz = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string() }).parse(raw))
  .handler(async ({ context, data }) => ({ questions: (await loadQuiz(context.supabase, data.id))?.quiz ?? [] }));

/** Marks a story as finished by its child, with the answers they chose. */
export const finishStory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z.object({ id: z.string().uuid(), answers: z.array(z.number().int().min(0).max(2)).max(QUIZ_LENGTH) }).parse(raw),
  )
  .handler(async ({ context, data }) => {
    const result = await recordCompletion(context.supabase, context.userId, data.id, data.answers);
    if (!result) throw new Error("Story not found");
    return result;
  });

/** Reading progress for each child in the signed-in parent's family. */
export const getProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ children: await loadProgress(context.supabase) }));
