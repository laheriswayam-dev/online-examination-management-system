import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { canViewResult } from "@/lib/result-service";
import { checkFacultyCourseAccess } from "@/lib/course-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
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
      return NextResponse.json({ error: "Examination attempt not found." }, { status: 404 });
    }

    // Role-based authorization & Course isolation
    if (user.role === "STUDENT") {
      if (attempt.studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
      }

      // Check whether official results have been published
      if (!canViewResult(attempt, "STUDENT")) {
        return NextResponse.json(
          {
            error: "Examination results are currently pending faculty evaluation and official publication.",
            isPublished: false,
          },
          { status: 403 }
        );
      }
    } else if (user.role === "FACULTY") {
      try {
        await checkFacultyCourseAccess(user.id, user.role, attempt.exam.courseId);
      } catch {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to instruct the course for this examination." },
          { status: 403 }
        );
      }
    }

    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

    const questionsWithFeedback = attempt.exam.questions.map((q) => {
      const ans = answerMap.get(q.id);
      return {
        id: q.id,
        prompt: q.prompt,
        type: q.type,
        points: q.points,
        studentAnswer: ans?.responseValue ?? null,
        awardedPoints: ans?.awardedPoints ?? 0,
        feedbackText: ans?.feedbackText ?? null,
        rubricNotes: q.rubricNotes,
      };
    });

    const isPassed = attempt.totalScore >= attempt.exam.passMarks;
    const percentage = attempt.exam.totalMarks > 0
      ? ((attempt.totalScore / attempt.exam.totalMarks) * 100).toFixed(1)
      : "0";

    return NextResponse.json({
      success: true,
      result: {
        attemptId: attempt.id,
        status: attempt.status,
        evaluationStatus: attempt.evaluationStatus,
        resultStatus: attempt.resultStatus,
        isPublished: attempt.isPublished,
        publishedAt: attempt.publishedAt,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        autoScore: attempt.autoScore,
        manualScore: attempt.manualScore,
        penaltyScore: attempt.penaltyScore,
        totalScore: attempt.totalScore,
        grade: attempt.grade,
        isGraded: attempt.isGraded,
        isPassed,
        percentage,
        feedbackComments: attempt.feedbackComments,
        exam: {
          id: attempt.exam.id,
          title: attempt.exam.title,
          course: attempt.exam.course,
          totalMarks: attempt.exam.totalMarks,
          passMarks: attempt.exam.passMarks,
          reEvaluationDeadline: attempt.exam.reEvaluationDeadline,
        },
        student: attempt.student,
        breakdown: questionsWithFeedback,
      },
    });
  } catch (error) {
    console.error("GET /api/results/[attemptId] error:", error);
    return NextResponse.json({ error: "Failed to fetch examination results." }, { status: 500 });
  }
}
