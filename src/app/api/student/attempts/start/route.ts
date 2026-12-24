import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { calculateExamExpiry, validateAndGetRemainingTime } from "@/lib/server-timer";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "STUDENT") {
      return NextResponse.json({ error: "Only registered students can launch an exam attempt." }, { status: 403 });
    }

    const { examId } = await request.json();
    if (!examId) {
      return NextResponse.json({ error: "Missing examId." }, { status: 400 });
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        rules: { where: { isActive: true } },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Examination does not exist." }, { status: 404 });
    }

    // Verify student enrollment in the examination's course
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_studentId: {
          courseId: exam.courseId,
          studentId: user.id,
        },
      },
    });

    if (!enrollment || enrollment.status !== "ENROLLED") {
      return NextResponse.json(
        { error: "Forbidden: You are not actively enrolled in the course for this examination." },
        { status: 403 }
      );
    }

    const now = new Date();
    const startTime = new Date(exam.startWindow);
    const endTime = new Date(exam.endWindow);

    if (exam.status === "DRAFT" || exam.status === "ARCHIVED" || exam.status === "CANCELLED") {
      return NextResponse.json(
        { error: `Examination is not available for candidate sitting (Status: ${exam.status}).` },
        { status: 403 }
      );
    }

    if (exam.status === "COMPLETED") {
      return NextResponse.json(
        { error: "Examination window has closed (Status: COMPLETED)." },
        { status: 400 }
      );
    }

    if (now < startTime) {
      return NextResponse.json(
        {
          error:
            "Examination window has not opened yet. Please wait until the scheduled availability start time.",
        },
        { status: 400 }
      );
    }

    if (exam.status === "SCHEDULED" && now > endTime) {
      return NextResponse.json(
        {
          error:
            "Examination availability window has closed. New attempts are no longer permitted.",
        },
        { status: 400 }
      );
    }

    const isScheduledWithinWindow =
      exam.status === "SCHEDULED" && startTime <= now && endTime >= now;

    if (exam.status !== "ACTIVE" && !isScheduledWithinWindow) {
      return NextResponse.json(
        { error: `Examination is not currently active (Status: ${exam.status}).` },
        { status: 400 }
      );
    }

    // Check for existing attempt
    let attempt = await prisma.examAttempt.findFirst({
      where: {
        examId,
        studentId: user.id,
      },
    });

    if (attempt) {
      // Check if attempt is still valid or expired
      const timeCheck = await validateAndGetRemainingTime(attempt.id);
      if (timeCheck.isExpired) {
        return NextResponse.json({
          error: "Your examination attempt has already expired.",
          attempt: timeCheck.attempt,
        }, { status: 400 });
      }

      if (attempt.status === "SUBMITTED" || attempt.status === "TERMINATED") {
        return NextResponse.json({
          error: `Examination has already been completed (${attempt.status}).`,
          attempt,
        }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        resumed: true,
        attemptId: attempt.id,
        remainingSeconds: timeCheck.remainingSeconds,
      });
    }

    // Create new attempt with frozen rule snapshot
    const expiresAt = calculateExamExpiry(now, exam.durationMinutes);
    const ruleSnapshotJson = JSON.stringify(
      exam.rules.map((r) => ({
        id: r.id,
        ruleKey: r.ruleKey,
        title: r.title,
        description: r.description,
        parameterValue: r.parameterValue,
        isActive: r.isActive,
        version: r.version,
      }))
    );

    attempt = await prisma.examAttempt.create({
      data: {
        examId,
        studentId: user.id,
        startedAt: now,
        expiresAt,
        status: "IN_PROGRESS",
        ruleSnapshotJson,
      },
    });

    // Record initial simulated heartbeat
    await prisma.proctorTelemetryEvent.create({
      data: {
        attemptId: attempt.id,
        eventType: "HEARTBEAT",
        detailsJson: JSON.stringify({ event: "Session initialized", latencyMs: 18 }),
        isSimulated: true,
      },
    });

    await logAudit({
      userId: user.id,
      action: "EXAM_ATTEMPT_STARTED",
      entityType: "ExamAttempt",
      entityId: attempt.id,
      details: { examId, expiresAt },
    });

    return NextResponse.json({
      success: true,
      resumed: false,
      attemptId: attempt.id,
      remainingSeconds: exam.durationMinutes * 60,
    }, { status: 201 });
  } catch (error) {
    console.error("POST /api/student/attempts/start error:", error);
    return NextResponse.json({ error: "Failed to initiate examination attempt." }, { status: 500 });
  }
}
