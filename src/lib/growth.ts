// Read & Grow rules: the after-story questions and the growth badges. Pure, so they are tested in src/test/growth.test.ts.

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index of the answer the story gives. */
  answer: number;
  /** A kind reminder that starts with "The story said". */
  storySaid: string;
}

export const QUIZ_LENGTH = 3;

export const BADGES = [
  { key: "seed", name: "Seed", storiesNeeded: 1 },
  { key: "sprout", name: "Sprout", storiesNeeded: 5 },
  { key: "tree", name: "Tree", storiesNeeded: 15 },
] as const;

export function badgesFor(storiesRead: number) {
  return BADGES.map((badge) => ({ ...badge, earned: storiesRead >= badge.storiesNeeded }));
}

/** The badge a child has just reached by going from `before` to `after` stories read, if any. */
export function newBadge(before: number, after: number): string | null {
  const reached = BADGES.filter((badge) => before < badge.storiesNeeded && after >= badge.storiesNeeded);
  return reached[reached.length - 1]?.name ?? null;
}

export function scoreAnswers(quiz: QuizQuestion[], answers: number[]): { total: number; correct: number } {
  const given = answers.slice(0, quiz.length);
  return { total: given.length, correct: given.filter((choice, index) => quiz[index]?.answer === choice).length };
}

/** Every answer gets encouragement; a missed one is never called wrong. */
export function feedbackFor(question: QuizQuestion, choice: number): string {
  return `${choice === question.answer ? "Well done!" : "Good try!"} ${question.storySaid}`;
}

/** Keeps only well-formed questions, whatever the writer returned. */
export function normalizeQuiz(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const quiz: QuizQuestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const question = typeof entry["question"] === "string" ? entry["question"].trim() : "";
    const options = Array.isArray(entry["options"])
      ? entry["options"].filter((option): option is string => typeof option === "string" && option.trim() !== "").slice(0, 3)
      : [];
    const answer = Number(entry["answer"]);
    const said = entry["storySaid"] ?? entry["story_said"];
    const reminder = typeof said === "string" ? said.trim() : "";
    if (!question || options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length || !reminder) continue;
    quiz.push({
      question,
      options,
      answer,
      storySaid: /^the story said/i.test(reminder) ? reminder : `The story said: ${reminder}`,
    });
    if (quiz.length === QUIZ_LENGTH) break;
  }
  return quiz;
}
