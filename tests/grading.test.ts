import { describe, it, expect } from "vitest";
import { evaluateObjectiveQuestion } from "@/lib/grading-engine";
import type { Question } from "@prisma/client";

describe("Grading Engine: Objective Evaluation", () => {
  const baseQuestion: Question = {
    id: "q1",
    examId: "exam1",
    prompt: "Sample Prompt",
    type: "MCQ",
    optionsJson: null,
    correctAnswerJson: null,
    acceptedAnswersJson: null,
    negativeMarks: 0,
    unit: null,
    difficulty: "MEDIUM",
    points: 10,
    rubricNotes: null,
    orderIndex: 1,
    createdAt: new Date(),
  };

  it("grades MCQ accurately with case insensitivity and whitespace trimming", () => {
    const q: Question = {
      ...baseQuestion,
      type: "MCQ",
      correctAnswerJson: JSON.stringify("RequestVote"),
      points: 10,
    };

    const correctRes = evaluateObjectiveQuestion(q, "RequestVote");
    expect(correctRes.isCorrect).toBe(true);
    expect(correctRes.awardedPoints).toBe(10);

    const lowercaseRes = evaluateObjectiveQuestion(q, "  requestvote ");
    expect(lowercaseRes.isCorrect).toBe(true);
    expect(lowercaseRes.awardedPoints).toBe(10);

    const incorrectRes = evaluateObjectiveQuestion(q, "AppendEntries");
    expect(incorrectRes.isCorrect).toBe(false);
    expect(incorrectRes.awardedPoints).toBe(0);
  });

  it("evaluates Multi-Select question requiring exact set matching regardless of order", () => {
    const q: Question = {
      ...baseQuestion,
      type: "MULTI_SELECT",
      correctAnswerJson: JSON.stringify(["Option A", "Option C"]),
      points: 15,
    };

    // Correct in reverse order
    const correctRes = evaluateObjectiveQuestion(q, JSON.stringify(["Option C", "Option A"]));
    expect(correctRes.isCorrect).toBe(true);
    expect(correctRes.awardedPoints).toBe(15);

    // Partial selection (only Option A) should fail full points
    const partialRes = evaluateObjectiveQuestion(q, JSON.stringify(["Option A"]));
    expect(partialRes.isCorrect).toBe(false);
    expect(partialRes.awardedPoints).toBe(0);

    // Extra selection
    const extraRes = evaluateObjectiveQuestion(q, JSON.stringify(["Option A", "Option B", "Option C"]));
    expect(extraRes.isCorrect).toBe(false);
    expect(extraRes.awardedPoints).toBe(0);
  });

  it("evaluates Short Answer keyword matching", () => {
    const q: Question = {
      ...baseQuestion,
      type: "SHORT_ANSWER",
      correctAnswerJson: JSON.stringify(["Consistency", "Strong Consistency"]),
      points: 8,
    };

    const match1 = evaluateObjectiveQuestion(q, "consistency");
    expect(match1.isCorrect).toBe(true);
    expect(match1.awardedPoints).toBe(8);

    const match2 = evaluateObjectiveQuestion(q, "Strong Consistency");
    expect(match2.isCorrect).toBe(true);
    expect(match2.awardedPoints).toBe(8);

    const noMatch = evaluateObjectiveQuestion(q, "Availability");
    expect(noMatch.isCorrect).toBe(false);
    expect(noMatch.awardedPoints).toBe(0);
  });

  it("evaluates True/False questions accurately with case insensitivity", () => {
    const q: Question = {
      ...baseQuestion,
      type: "TRUE_FALSE",
      correctAnswerJson: JSON.stringify("True"),
      points: 5,
      negativeMarks: 1,
    };

    const matchTrue = evaluateObjectiveQuestion(q, "True");
    expect(matchTrue.isCorrect).toBe(true);
    expect(matchTrue.awardedPoints).toBe(5);

    const matchLower = evaluateObjectiveQuestion(q, " true ");
    expect(matchLower.isCorrect).toBe(true);
    expect(matchLower.awardedPoints).toBe(5);

    const wrong = evaluateObjectiveQuestion(q, "False", true);
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.awardedPoints).toBe(0);
    expect(wrong.penaltyPoints).toBe(1);
  });

  it("leaves Essay questions for manual faculty evaluation", () => {
    const q: Question = {
      ...baseQuestion,
      type: "ESSAY",
      correctAnswerJson: null,
      points: 20,
    };

    const essayRes = evaluateObjectiveQuestion(q, "Detailed thesis on distributed consensus...");
    expect(essayRes.isCorrect).toBe(null);
    expect(essayRes.awardedPoints).toBe(0);
    expect(essayRes.feedback).toContain("Pending faculty evaluation");
  });
});
