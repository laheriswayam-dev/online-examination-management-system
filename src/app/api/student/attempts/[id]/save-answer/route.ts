import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { validateAndGetRemainingTime } from "@/lib/server-timer";
import { AnswerSaveSchema } from "@/lib/validations";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "STUDENT") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id: attemptId } = await params;
    const timeCheck = await validateAndGetRemainingTime(attemptId);

    if (timeCheck.isExpired || timeCheck.attempt.status !== "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Examination attempt is closed. Cannot save answers." },
        { status: 403 }
      );
    }

    if (timeCheck.attempt.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = AnswerSaveSchema.safeParse({
      ...body,
      attemptId,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { questionId, responseValue } = parsed.data;

    const answer = await prisma.answer.upsert({
      where: {
        attemptId_questionId: {
          attemptId,
          questionId,
        },
      },
      create: {
        attemptId,
        questionId,
        responseValue: responseValue ?? null,
      },
      update: {
        responseValue: responseValue ?? null,
        savedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      savedAt: answer.savedAt,
    });
  } catch (error) {
    console.error("POST /api/student/attempts/[id]/save-answer error:", error);
    return NextResponse.json({ error: "Failed to autosave answer." }, { status: 500 });
  }
}
