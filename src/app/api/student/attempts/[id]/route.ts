import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { validateAndGetRemainingTime } from "@/lib/server-timer";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id: attemptId } = await params;

    const timeCheck = await validateAndGetRemainingTime(attemptId);
    const { attempt, remainingSeconds, isExpired } = timeCheck;

    if (user.role === "STUDENT" && attempt.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    // Fetch questions and existing answers
    const exam = await prisma.exam.findUniqueOrThrow({
      where: { id: attempt.examId },
      include: {
        course: true,
        rules: { where: { isActive: true } },
        questions: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            examId: true,
            prompt: true,
            type: true,
            optionsJson: true,
            points: true,
            orderIndex: true,
            // Notice: correctAnswerJson and rubricNotes are excluded!
          },
        },
      },
    });

    const answers = await prisma.answer.findMany({
      where: { attemptId },
      select: {
        questionId: true,
        responseValue: true,
        savedAt: true,
      },
    });

    const answerMap: Record<string, string | null> = {};
    answers.forEach((a) => {
      answerMap[a.questionId] = a.responseValue;
    });

    let activeRules = exam.rules;
    if (attempt.ruleSnapshotJson) {
      try {
        const parsedSnapshot = JSON.parse(attempt.ruleSnapshotJson);
        if (Array.isArray(parsedSnapshot) && parsedSnapshot.length > 0) {
          activeRules = parsedSnapshot;
        }
      } catch {
        // fallback to exam.rules
      }
    }

    return NextResponse.json({
      success: true,
      attempt: {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        remainingSeconds,
        isExpired,
      },
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        course: exam.course,
        rules: activeRules,
        questions: exam.questions,
      },
      savedAnswers: answerMap,
    });
  } catch (error) {
    console.error("GET /api/student/attempts/[id] error:", error);
    return NextResponse.json({ error: "Failed to retrieve examination attempt." }, { status: 500 });
  }
}
