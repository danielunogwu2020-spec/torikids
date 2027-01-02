import { describe, expect, it } from "vitest";

import { badgesFor, feedbackFor, newBadge, normalizeQuiz, scoreAnswers, type QuizQuestion } from "@/lib/growth";

const question: QuizQuestion = {
  question: "What did Ada share?",
  options: ["A mango", "A drum", "A kite"],
  answer: 0,
  storySaid: "The story said Ada shared her mango with Tunde.",
};

describe("Read & Grow rules", () => {
  it("awards Seed at the first story, Sprout at 5 and Tree at 15", () => {
    const earned = (read: number) => badgesFor(read).filter((badge) => badge.earned).map((badge) => badge.name);
    expect(earned(0)).toEqual([]);
    expect(earned(1)).toEqual(["Seed"]);
    expect(earned(4)).toEqual(["Seed"]);
    expect(earned(5)).toEqual(["Seed", "Sprout"]);
    expect(earned(14)).toEqual(["Seed", "Sprout"]);
    expect(earned(15)).toEqual(["Seed", "Sprout", "Tree"]);
  });

  it("names the badge a child has just reached", () => {
    expect(newBadge(0, 1)).toBe("Seed");
    expect(newBadge(4, 5)).toBe("Sprout");
    expect(newBadge(14, 15)).toBe("Tree");
    expect(newBadge(1, 2)).toBeNull();
    expect(newBadge(5, 5)).toBeNull();
  });

  it("never calls an answer wrong", () => {
    expect(feedbackFor(question, 0)).toBe("Well done! The story said Ada shared her mango with Tunde.");
    expect(feedbackFor(question, 2)).toBe("Good try! The story said Ada shared her mango with Tunde.");
    expect(feedbackFor(question, 1).toLowerCase()).not.toContain("wrong");
  });

  it("counts the questions answered and the ones answered correctly", () => {
    expect(scoreAnswers([question, question, question], [0, 1, 0])).toEqual({ total: 3, correct: 2 });
    expect(scoreAnswers([question], [])).toEqual({ total: 0, correct: 0 });
  });

  it("keeps at most 3 well-formed questions", () => {
    const raw = [
      { question: "Q1", options: ["a", "b", "c"], answer: 1, story_said: "Ada smiled." },
      { question: "broken", options: ["a"], answer: 0, story_said: "x" },
      { question: "Q2", options: ["a", "b"], answer: 5, story_said: "x" },
      question,
      question,
      question,
    ];
    const quiz = normalizeQuiz(raw);
    expect(quiz).toHaveLength(3);
    expect(quiz[0]?.storySaid).toBe("The story said: Ada smiled.");
    expect(normalizeQuiz("nope")).toEqual([]);
  });
});
