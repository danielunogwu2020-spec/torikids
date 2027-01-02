import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

import { normalizeQuiz, type QuizQuestion } from "./growth";

/** The wording rules for the after-story questions, shared with the story writer's prompt. */
export const QUIZ_RULES = `- Exactly THREE gentle multiple-choice questions about what happened in THIS story, answerable by a child who listened.
- Each has exactly three short answer choices; one is what the story said, the other two are kind, plausible and never silly or scary.
- "answer" is the position of the right choice: 0, 1 or 2. Vary the position.
- "story_said" is one short warm sentence that starts with "The story said" and gives the answer.
- Child-safe, encouraging words only. Never use "wrong", "incorrect", "bad", "fail" or "mistake".`;

const schema = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answer: { type: "integer" },
          story_said: { type: "string" },
        },
        required: ["question", "options", "answer", "story_said"],
        additionalProperties: false,
      },
    },
  },
  required: ["questions"],
  additionalProperties: false,
} as const;

/** Writes the three questions for a story that was saved before Read & Grow existed. Empty when it cannot. */
export async function writeQuiz(story: { title: string; text: string; language: string; age: number }): Promise<QuizQuestion[]> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: `You write gentle reading questions for ToriKids, a bedtime story app for African children and families.\n${QUIZ_RULES}\n- Write for a child aged ${story.age}, in ${story.language === "pidgin" ? "gentle Nigerian Pidgin (keep the opening words \"The story said\" in English)" : "warm simple English"}.`,
      input: [{ role: "user", content: `Return JSON with the three questions for this story.\n\nTitle: ${story.title}\n\n${story.text}` }],
      text: { format: { type: "json_schema", name: "story_questions", schema, strict: true } },
    });
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.completed") completed = true;
    }
    if (!completed) return [];
    return normalizeQuiz((JSON.parse(text) as { questions?: unknown }).questions);
  } catch (error) {
    if (error instanceof GatewayError) console.error("Story questions could not be written", error.code, error.ids);
    else console.error("Story questions could not be written", error);
    return [];
  }
}
