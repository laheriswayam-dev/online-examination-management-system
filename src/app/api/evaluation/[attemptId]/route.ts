import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ManualEvaluationSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";
import { checkFacultyCourseAccess } from "@/lib/course-service";
import { combineEvaluatedScores } from "@/lib/grading-engine";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Examiner access required." }, { status: 403 });
    }

    const { attemptId } = await params;

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            matriculationNumber: true,
            department: true,
          },
        },
        exam: {
          include: {
            course: true,
            questions: {
              orderBy: { orderIndex: "asc" },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    // Enforce course assignment authorization for faculty
    if (user.role === "FACULTY") {
      try {
        await checkFacultyCourseAccess(user.id, user.role, attempt.exam.courseId);
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || "Forbidden: You are not assigned to instruct this course." },
          { status: 403 }
        );
      }
    }

    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

    const questionsWithAnswers = attempt.exam.questions.map((q) => {
      const ans = answerMap.get(q.id);
      return {
        ...q,
        studentAnswer: ans?.responseValue ?? null,
        awardedPoints: ans?.awardedPoints ?? null,
        feedbackText: ans?.feedbackText ?? null,
        savedAt: ans?.savedAt ?? null,
      };
    });

    return NextResponse.json({
      success: true,
      attempt: {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        autoScore: attempt.autoScore,
        manualScore: attempt.manualScore,
        totalScore: attempt.totalScore,
        isGraded: attempt.isGraded,
        feedbackComments: attempt.feedbackComments,
        student: attempt.student,
        exam: {
          id: attempt.exam.id,
          title: attempt.exam.title,
          totalMarks: attempt.exam.totalMarks,
          passMarks: attempt.exam.passMarks,
          course: attempt.exam.course,
        },
        questions: questionsWithAnswers,
      },
    });
  } catch (error) {
    console.error("GET /api/evaluation/[attemptId] error:", error);
    return NextResponse.json({ error: "Failed to fetch evaluation session." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Examiner access required." }, { status: 403 });
    }

    const { attemptId } = await params;
    const body = await request.json();

    const parsed = ManualEvaluationSchema.safeParse({
      ...body,
      attemptId,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { questionEvaluations, overallFeedback } = parsed.data;

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          include: { questions: true },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    if (user.role === "FACULTY") {
      try {
        await checkFacultyCourseAccess(user.id, user.role, attempt.exam.courseId);
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || "Forbidden: You are not assigned to instruct this course." },
          { status: 403 }
        );
      }
    }

    const questionMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
    const submittedEvalMap = new Map(questionEvaluations.map((item) => [item.questionId, item]));
    const existingAnswerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

    // Validate question affiliation and max point boundaries
    for (const item of questionEvaluations) {
      const q = questionMap.get(item.questionId);
      if (!q) {
        return NextResponse.json(
          { error: `Invalid question reference (${item.questionId}) for this examination.` },
          { status: 400 }
        );
      }
      if (!Number.isFinite(item.awardedPoints) || item.awardedPoints < 0 || item.awardedPoints > q.points) {
        return NextResponse.json(
          {
            error: `Awarded points (${item.awardedPoints}) for question "${q.prompt.slice(0, 40)}..." cannot exceed maximum question marks (${q.points} pts).`,
          },
          { status: 400 }
        );
      }
    }

    // Verify all required descriptive (ESSAY) questions have an evaluated score before finalization
    for (const q of attempt.exam.questions) {
      if (q.type === "ESSAY") {
        const submittedItem = submittedEvalMap.get(q.id);
        const existingAns = existingAnswerMap.get(q.id);
        const hasValidScore =
          (submittedItem && Number.isFinite(submittedItem.awardedPoints)) ||
          (existingAns && existingAns.awardedPoints !== null && existingAns.awardedPoints !== undefined);

        if (!hasValidScore) {
          return NextResponse.json(
            {
              error: `Cannot finalize evaluation: Required descriptive question "${q.prompt.slice(0, 40)}..." has not been assigned a valid rubric score.`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Update individual answers with scores and feedback inside a transaction
    const updatedAttempt = await prisma.$transaction(async (tx) => {
      for (const item of questionEvaluations) {
        await tx.answer.upsert({
          where: {
            attemptId_questionId: {
              attemptId,
              questionId: item.questionId,
            },
          },
          create: {
            attemptId,
            questionId: item.questionId,
            awardedPoints: item.awardedPoints,
            feedbackText: item.feedbackText ?? null,
          },
          update: {
            awardedPoints: item.awardedPoints,
            feedbackText: item.feedbackText ?? null,
          },
        });
      }

      // Recompute objective (autoScore) and subjective (manualScore) from all saved answers without double-counting
      const allAnswers = await tx.answer.findMany({
        where: { attemptId },
      });

      let objectiveScoreTotal = 0;
      let manualScoreTotal = 0;

      for (const ans of allAnswers) {
        const q = questionMap.get(ans.questionId);
        if (!q) continue;
        const pts = ans.awardedPoints ?? 0;
        if (q.type === "ESSAY") {
          manualScoreTotal += pts;
        } else {
          objectiveScoreTotal += pts;
        }
      }

      const combined = combineEvaluatedScores({
        autoScore: objectiveScoreTotal,
        manualScore: manualScoreTotal,
        penaltyScore: attempt.penaltyScore ?? 0,
        passMarks: attempt.exam.passMarks,
        maxMarks: attempt.exam.totalMarks,
      });

      const isAlreadyPublished = Boolean(attempt.isPublished || attempt.exam.isResultPublished);

      return tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          autoScore: objectiveScoreTotal,
          manualScore: manualScoreTotal,
          totalScore: combined.totalScore,
          percentage: combined.percentage,
          grade: combined.grade,
          feedbackComments: overallFeedback ?? null,
          isGraded: true,
          evaluationStatus: "EVALUATED",
          resultStatus: isAlreadyPublished ? "PUBLISHED" : "READY_FOR_PUBLICATION",
        },
      });
    });

    await logAudit({
      userId: user.id,
      action: "MANUAL_EVALUATION_COMPLETED",
      entityType: "ExamAttempt",
      entityId: attemptId,
      details: {
        studentId: attempt.studentId,
        autoScore: updatedAttempt.autoScore,
        manualScore: updatedAttempt.manualScore,
        totalScore: updatedAttempt.totalScore,
        grade: updatedAttempt.grade,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Evaluation successfully recorded and finalized.",
      attempt: updatedAttempt,
    });
  } catch (error) {
    console.error("POST /api/evaluation/[attemptId] error:", error);
    return NextResponse.json({ error: "Failed to save evaluation." }, { status: 500 });
  }
}
