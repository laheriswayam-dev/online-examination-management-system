import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ProctorInterventionSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden: Proctor access required." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = ProctorInterventionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { attemptId, action, additionalMinutes, message } = parsed.data;

    const attempt = await prisma.examAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: { student: true, exam: true },
    });

    let updatedAttempt = attempt;

    if (action === "ADD_TIME") {
      const minutesToAdd = additionalMinutes || 5;
      const newExpiresAt = new Date(attempt.expiresAt.getTime() + minutesToAdd * 60 * 1000);

      updatedAttempt = await prisma.examAttempt.update({
        where: { id: attemptId },
        data: {
          expiresAt: newExpiresAt,
          status: "IN_PROGRESS", // revive if it had timed out
        },
        include: { student: true, exam: true },
      });
    } else if (action === "TERMINATE_SESSION") {
      updatedAttempt = await prisma.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: "TERMINATED",
          submittedAt: new Date(),
          feedbackComments: `Session terminated by proctor ${user.fullName}: ${message}`,
        },
        include: { student: true, exam: true },
      });
    }

    // Record intervention event in telemetry
    await prisma.proctorTelemetryEvent.create({
      data: {
        attemptId,
        eventType: "PROCTOR_INTERVENTION",
        detailsJson: JSON.stringify({
          action,
          proctorName: user.fullName,
          proctorRole: user.role,
          message,
          additionalMinutes,
          executedAt: new Date(),
        }),
        isSimulated: true,
      },
    });

    await logAudit({
      userId: user.id,
      action: `PROCTOR_INTERVENTION_${action}`,
      entityType: "ExamAttempt",
      entityId: attemptId,
      details: {
        studentId: attempt.studentId,
        studentName: attempt.student.fullName,
        action,
        message,
        additionalMinutes,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Intervention ${action} applied successfully.`,
      attempt: updatedAttempt,
    });
  } catch (error) {
    console.error("POST /api/proctor/intervene error:", error);
    return NextResponse.json({ error: "Failed to execute proctor intervention." }, { status: 500 });
  }
}
