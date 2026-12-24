import prisma from "./prisma";
import type { Question } from "@prisma/client";
import { calculateLetterGrade } from "./gradebook-service";

export interface GradeResult {
  isCorrect: boolean | null; // null for subjective / essay requiring manual evaluation
  awardedPoints: number;
  penaltyPoints: number;
  feedback?: string;
}

/**
 * Combines objective, manual, and penalty scores, enforcing bounds [0, maxMarks],
 * percentage calculation, and letter grade assignment.
 */
export function combineEvaluatedScores({
  autoScore,
  manualScore,
  penaltyScore = 0,
  passMarks,
  maxMarks,
}: {
  autoScore: number;
  manualScore: number;
  penaltyScore?: number;
  passMarks: number;
  maxMarks: number;
}) {
  const rawTotal = autoScore + manualScore - penaltyScore;
  const totalScore = Math.max(0, Math.min(rawTotal, maxMarks));
  const percentage = maxMarks > 0 ? parseFloat(((totalScore / maxMarks) * 100).toFixed(1)) : 0;
  const grade = calculateLetterGrade(totalScore, passMarks, maxMarks);
  const isPassed = totalScore >= passMarks;

  return {
    rawTotal,
    totalScore,
    percentage,
    grade,
    isPassed,
  };
}

/**
 * Objective scoring evaluation with negative marking and all-or-nothing multi-select rules.
 */
export function evaluateObjectiveQuestion(
  question: Question,
  responseValue: string | null | undefined,
  negativeMarkingEnabled: boolean = false
): GradeResult {
  if (!responseValue || responseValue.trim() === "" || responseValue === "[]") {
    // Unanswered questions do not receive penalties unless explicitly required
    return {
      isCorrect: false,
      awardedPoints: 0,
      penaltyPoints: 0,
      feedback: "Unanswered.",
    };
  }

  const { type, points, correctAnswerJson, negativeMarks } = question;
  const penalty = negativeMarkingEnabled ? Math.abs(negativeMarks || 0) : 0;

  if (type === "ESSAY") {
    // Subjective question requires faculty rubric evaluation
    return {
      isCorrect: null,
      awardedPoints: 0,
      penaltyPoints: 0,
      feedback: "Pending faculty evaluation against rubric.",
    };
  }

  if (!correctAnswerJson) {
    return {
      isCorrect: null,
      awardedPoints: 0,
      penaltyPoints: 0,
      feedback: "No official answer key configured.",
    };
  }

  try {
    if (type === "MCQ" || type === "TRUE_FALSE") {
      let expected = correctAnswerJson.trim();
      try {
        const parsed = JSON.parse(correctAnswerJson);
        if (typeof parsed === "string" || typeof parsed === "boolean") expected = String(parsed);
        else if (Array.isArray(parsed) && parsed.length > 0) expected = String(parsed[0]);
      } catch {
        // use raw
      }

      const isMatch = responseValue.trim().toLowerCase() === expected.trim().toLowerCase();
      return {
        isCorrect: isMatch,
        awardedPoints: isMatch ? points : 0,
        penaltyPoints: !isMatch ? penalty : 0,
        feedback: isMatch ? "Correct" : penalty > 0 ? `Incorrect (-${penalty} penalty applied).` : "Incorrect response.",
      };
    }

    if (type === "MULTI_SELECT") {
      let expectedArr: string[] = [];
      try {
        const parsed = JSON.parse(correctAnswerJson);
        expectedArr = Array.isArray(parsed)
          ? parsed.map((s) => String(s).trim().toLowerCase())
          : [String(parsed).trim().toLowerCase()];
      } catch {
        expectedArr = [correctAnswerJson.trim().toLowerCase()];
      }

      let responseArr: string[] = [];
      try {
        const parsed = JSON.parse(responseValue);
        responseArr = Array.isArray(parsed)
          ? parsed.map((s) => String(s).trim().toLowerCase())
          : [String(parsed).trim().toLowerCase()];
      } catch {
        responseArr = [responseValue.trim().toLowerCase()];
      }

      expectedArr.sort();
      responseArr.sort();

      // All-or-Nothing evaluation standard
      const isMatch =
        expectedArr.length === responseArr.length &&
        expectedArr.every((val, index) => val === responseArr[index]);

      return {
        isCorrect: isMatch,
        awardedPoints: isMatch ? points : 0,
        penaltyPoints: !isMatch ? penalty : 0,
        feedback: isMatch
          ? "All correct options identified."
          : penalty > 0
            ? `Incomplete/incorrect selection (-${penalty} penalty applied).`
            : "Incomplete or incorrect selection set.",
      };
    }

    if (type === "SHORT_ANSWER") {
      let acceptedKeys: string[] = [];
      if (question.acceptedAnswersJson) {
        try {
          const parsed = JSON.parse(question.acceptedAnswersJson);
          if (Array.isArray(parsed)) acceptedKeys = parsed.map((k) => String(k).trim().toLowerCase());
        } catch {
          // ignore
        }
      }

      if (acceptedKeys.length === 0) {
        try {
          const parsed = JSON.parse(correctAnswerJson);
          acceptedKeys = Array.isArray(parsed)
            ? parsed.map((s) => String(s).trim().toLowerCase())
            : [String(parsed).trim().toLowerCase()];
        } catch {
          acceptedKeys = [correctAnswerJson.trim().toLowerCase()];
        }
      }

      const cleanResponse = responseValue.trim().toLowerCase();
      const isMatch = acceptedKeys.some((k) => k === cleanResponse);

      return {
        isCorrect: isMatch,
        awardedPoints: isMatch ? points : 0,
        penaltyPoints: !isMatch ? penalty : 0,
        feedback: isMatch ? "Accepted keyword match." : "Response did not match accepted key.",
      };
    }
  } catch (error) {
    console.error("Grading evaluation error:", error);
  }

  return { isCorrect: null, awardedPoints: 0, penaltyPoints: 0, feedback: "Evaluation error." };
}

/**
 * Executes full automatic scoring across all answers for an ExamAttempt upon submission.
 * Enforces bounded scores [0, maxMarks], distinct lifecycle statuses, and negative marking.
 */
export async function gradeAttempt(attemptId: string) {
  const attempt = await prisma.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      exam: {
        include: { questions: true },
      },
      answers: true,
    },
  });

  const questionMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
  let autoScore = 0;
  let penaltyScore = 0;
  let hasPendingSubjective = false;

  for (const answer of attempt.answers) {
    const question = questionMap.get(answer.questionId);
    if (!question) continue;

    if (question.type === "ESSAY") {
      hasPendingSubjective = true;
      continue;
    }

    const evalResult = evaluateObjectiveQuestion(
      question,
      answer.responseValue,
      attempt.exam.negativeMarkingEnabled
    );

    if (evalResult.isCorrect !== null) {
      autoScore += evalResult.awardedPoints;
      penaltyScore += evalResult.penaltyPoints;

      await prisma.answer.update({
        where: { id: answer.id },
        data: {
          awardedPoints: evalResult.awardedPoints,
          feedbackText: evalResult.feedback,
        },
      });
    }
  }

  // Ensure unanswered questions are recorded
  const answeredQuestionIds = new Set(attempt.answers.map((a) => a.questionId));
  for (const question of attempt.exam.questions) {
    if (!answeredQuestionIds.has(question.id)) {
      if (question.type === "ESSAY") {
        hasPendingSubjective = true;
      }
      await prisma.answer.create({
        data: {
          attemptId: attempt.id,
          questionId: question.id,
          responseValue: null,
          awardedPoints: 0,
          feedbackText: "Unanswered question.",
        },
      });
    }
  }

  const manualScore = attempt.manualScore ?? 0;
  const rawTotal = autoScore + manualScore - penaltyScore;
  const maxMarks = attempt.exam.totalMarks;
  const totalScore = Math.max(0, Math.min(rawTotal, maxMarks));
  const percentage = maxMarks > 0 ? parseFloat(((totalScore / maxMarks) * 100).toFixed(1)) : 0;
  const grade = calculateLetterGrade(totalScore, attempt.exam.passMarks, maxMarks);

  const evaluationStatus = hasPendingSubjective ? "PENDING_MANUAL" : "AUTO_GRADED";
  const resultStatus = hasPendingSubjective ? "DRAFT" : "READY_FOR_PUBLICATION";

  const updatedAttempt = await prisma.examAttempt.update({
    where: { id: attemptId },
    data: {
      autoScore,
      penaltyScore,
      totalScore,
      percentage,
      grade,
      isGraded: !hasPendingSubjective,
      evaluationStatus,
      resultStatus: attempt.isPublished ? "PUBLISHED" : resultStatus,
    },
  });

  return updatedAttempt;
}
