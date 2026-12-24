import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { gradeAttempt } from "@/lib/grading-engine";
import { logAudit } from "@/lib/audit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "STUDENT") {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id: attemptId } = await params;

    const attempt = await prisma.examAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: { exam: true },
    });

    if (attempt.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden access." }, { status: 403 });
    }

    if (attempt.status === "SUBMITTED" || attempt.status === "TERMINATED") {
      return NextResponse.json({
        error: `Attempt has already been finalized (${attempt.status}).`,
        attempt,
      }, { status: 400 });
    }

    // Mark as submitted
    await prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        status: "SUBMITTED",
        submittedAt: new Date(),
      },
    });

    // Run grading engine
    const gradedAttempt = await gradeAttempt(attemptId);

    await logAudit({
      userId: user.id,
      action: "EXAM_SUBMITTED_BY_STUDENT",
      entityType: "ExamAttempt",
      entityId: attemptId,
      details: {
        examId: attempt.examId,
        autoScore: gradedAttempt.autoScore,
        isGraded: gradedAttempt.isGraded,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Examination submission received and evaluated.",
      attempt: gradedAttempt,
    });
  } catch (error) {
    console.error("POST /api/student/attempts/[id]/submit error:", error);
    return NextResponse.json({ error: "Failed to submit examination." }, { status: 500 });
  }
}
