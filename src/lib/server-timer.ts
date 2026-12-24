import prisma from "./prisma";
import { gradeAttempt } from "./grading-engine";
import { logAudit } from "./audit";

/**
 * Computes official server-authoritative expiration date.
 */
export function calculateExamExpiry(startedAt: Date, durationMinutes: number): Date {
  const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);
  return expiresAt;
}

/**
 * Validates remaining time on an attempt using server clock.
 * Automatically auto-submits with TIMED_OUT status if clock has run out.
 */
export async function validateAndGetRemainingTime(attemptId: string) {
  const attempt = await prisma.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      exam: true,
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          matriculationNumber: true,
        },
      },
    },
  });

  const now = Date.now();
  const expiresAtMs = attempt.expiresAt.getTime();
  const remainingSeconds = Math.max(0, Math.floor((expiresAtMs - now) / 1000));
  const isExpired = remainingSeconds <= 0;

  if (isExpired && attempt.status === "IN_PROGRESS") {
    // Server-authoritative expiration trigger
    const updated = await prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        status: "TIMED_OUT",
        submittedAt: new Date(),
      },
    });

    await gradeAttempt(attemptId);

    await logAudit({
      userId: attempt.studentId,
      action: "EXAM_AUTO_SUBMIT_TIMEOUT",
      entityType: "ExamAttempt",
      entityId: attemptId,
      details: {
        examId: attempt.examId,
        expiredAt: attempt.expiresAt,
        systemTimestamp: new Date(),
      },
    });

    return {
      isExpired: true,
      remainingSeconds: 0,
      attempt: updated,
    };
  }

  return {
    isExpired,
    remainingSeconds,
    attempt,
  };
}
