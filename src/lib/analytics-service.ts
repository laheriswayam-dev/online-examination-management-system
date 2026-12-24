import prisma from "./prisma";
import { checkFacultyCourseAccess } from "./course-service";

export interface ExamAnalyticsSummary {
  exam: {
    id: string;
    title: string;
    courseCode: string;
    courseTitle: string;
    totalMarks: number;
    passMarks: number;
    isResultPublished: boolean;
  };
  totalEnrolled: number;
  participationCount: number;
  participationPercentage: number;
  averageScore: number;
  medianScore: number;
  highestScore: number;
  lowestScore: number;
  passCount: number;
  failCount: number;
  passPercentage: number;
  failPercentage: number;
  gradeDistribution: Record<string, number>;
  isProvisional: boolean;
  questionStatistics: Array<{
    questionId: string;
    orderIndex: number;
    prompt: string;
    type: string;
    points: number;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    successRate: number;
    averageMarksAwarded: number;
    isLowSuccessAlert: boolean;
  }>;
}

/**
 * Computes statistically sound examination analytics from actual database records.
 * Clearly flags provisional vs published result metrics.
 */
export async function getExamAnalytics(
  examId: string,
  userId: string,
  userRole: string
): Promise<ExamAnalyticsSummary> {
  const exam = await prisma.exam.findUniqueOrThrow({
    where: { id: examId },
    include: {
      course: {
        include: {
          _count: { select: { enrollments: true } },
        },
      },
      questions: {
        orderBy: { orderIndex: "asc" },
      },
      attempts: {
        where: {
          status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
        },
        include: {
          answers: true,
        },
      },
    },
  });

  await checkFacultyCourseAccess(userId, userRole, exam.courseId);

  const totalEnrolled = exam.course._count.enrollments;
  const attempts = exam.attempts;
  const participationCount = attempts.length;
  const participationPercentage =
    totalEnrolled > 0 ? parseFloat(((participationCount / totalEnrolled) * 100).toFixed(1)) : 0;

  if (participationCount === 0) {
    return {
      exam: {
        id: exam.id,
        title: exam.title,
        courseCode: exam.course.code,
        courseTitle: exam.course.title,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        isResultPublished: exam.isResultPublished,
      },
      totalEnrolled,
      participationCount: 0,
      participationPercentage: 0,
      averageScore: 0,
      medianScore: 0,
      highestScore: 0,
      lowestScore: 0,
      passCount: 0,
      failCount: 0,
      passPercentage: 0,
      failPercentage: 0,
      gradeDistribution: { "A+": 0, A: 0, B: 0, C: 0, D: 0, F: 0 },
      isProvisional: !exam.isResultPublished,
      questionStatistics: [],
    };
  }

  // Scores calculations
  const scores = attempts.map((a) => a.totalScore).sort((a, b) => a - b);
  const sumScores = scores.reduce((acc, val) => acc + val, 0);
  const averageScore = parseFloat((sumScores / scores.length).toFixed(1));
  const highestScore = scores[scores.length - 1];
  const lowestScore = scores[0];

  // Median
  const mid = Math.floor(scores.length / 2);
  const medianScore =
    scores.length % 2 !== 0 ? scores[mid] : parseFloat(((scores[mid - 1] + scores[mid]) / 2).toFixed(1));

  // Pass / Fail
  const passCount = attempts.filter((a) => a.totalScore >= exam.passMarks).length;
  const failCount = participationCount - passCount;
  const passPercentage = parseFloat(((passCount / participationCount) * 100).toFixed(1));
  const failPercentage = parseFloat(((failCount / participationCount) * 100).toFixed(1));

  // Grade Distribution
  const gradeDistribution: Record<string, number> = { "A+": 0, A: 0, B: 0, C: 0, D: 0, F: 0 };
  attempts.forEach((a) => {
    const g = a.grade || (a.totalScore >= exam.passMarks ? "B" : "F");
    if (gradeDistribution[g] !== undefined) gradeDistribution[g]++;
    else gradeDistribution["F"]++;
  });

  // Question-Level Statistics
  const questionStatistics = exam.questions.map((q) => {
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let marksSum = 0;

    attempts.forEach((att) => {
      const ans = att.answers.find((a) => a.questionId === q.id);
      if (!ans || !ans.responseValue || ans.responseValue.trim() === "" || ans.responseValue === "[]") {
        unansweredCount++;
      } else if ((ans.awardedPoints ?? 0) >= q.points * 0.75) {
        correctCount++;
        marksSum += ans.awardedPoints ?? 0;
      } else {
        incorrectCount++;
        marksSum += ans.awardedPoints ?? 0;
      }
    });

    const successRate =
      participationCount > 0 ? parseFloat(((correctCount / participationCount) * 100).toFixed(1)) : 0;
    const averageMarksAwarded =
      participationCount > 0 ? parseFloat((marksSum / participationCount).toFixed(1)) : 0;

    return {
      questionId: q.id,
      orderIndex: q.orderIndex,
      prompt: q.prompt,
      type: q.type,
      points: q.points,
      correctCount,
      incorrectCount,
      unansweredCount,
      successRate,
      averageMarksAwarded,
      isLowSuccessAlert: successRate < 35.0, // Alert faculty to questions with unexpectedly low success
    };
  });

  return {
    exam: {
      id: exam.id,
      title: exam.title,
      courseCode: exam.course.code,
      courseTitle: exam.course.title,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      isResultPublished: exam.isResultPublished,
    },
    totalEnrolled,
    participationCount,
    participationPercentage,
    averageScore,
    medianScore,
    highestScore,
    lowestScore,
    passCount,
    failCount,
    passPercentage,
    failPercentage,
    gradeDistribution,
    isProvisional: !exam.isResultPublished,
    questionStatistics,
  };
}
