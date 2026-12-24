import prisma from "./prisma";
import { createNotification } from "./notification-service";
import { logAudit } from "./audit";
import { calculateLetterGrade } from "./gradebook-service";

/**
 * Submits a formal academic re-evaluation request by an examinee.
 */
export async function submitReEvaluationRequest({
  attemptId,
  studentId,
  questionId,
  reason,
  explanation,
}: {
  attemptId: string;
  studentId: string;
  questionId?: string | null;
  reason: string;
  explanation: string;
}) {
  const attempt = await prisma.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          course: {
            include: {
              facultyAssignments: true,
            },
          },
        },
      },
    },
  });

  if (attempt.studentId !== studentId) {
    throw new Error("Forbidden: You cannot request re-evaluation for another candidate's paper.");
  }

  if (!attempt.isPublished && attempt.resultStatus !== "PUBLISHED") {
    throw new Error("Bad Request: Re-evaluation can only be requested for officially published results.");
  }

  // Check deadline window if set
  if (attempt.exam.reEvaluationDeadline && new Date() > attempt.exam.reEvaluationDeadline) {
    throw new Error("Bad Request: The deadline for requesting re-evaluation for this exam has elapsed.");
  }

  // Check if an open request already exists
  const existing = await prisma.reEvaluationRequest.findFirst({
    where: {
      attemptId,
      status: { in: ["SUBMITTED", "UNDER_REVIEW"] },
      ...(questionId ? { questionId } : {}),
    },
  });

  if (existing) {
    throw new Error("Bad Request: An active re-evaluation request is already pending for this examination.");
  }

  const request = await prisma.reEvaluationRequest.create({
    data: {
      attemptId,
      courseId: attempt.exam.courseId,
      examId: attempt.examId,
      studentId,
      questionId: questionId || null,
      reason,
      explanation,
      status: "SUBMITTED",
      originalScore: attempt.totalScore,
      markDifference: 0.0,
    },
  });

  // Notify assigned course faculty
  for (const fa of attempt.exam.course.facultyAssignments) {
    await createNotification({
      userId: fa.facultyId,
      title: "New Re-Evaluation Request",
      message: `A candidate submitted a re-evaluation request for ${attempt.exam.course.code}: ${attempt.exam.title}.`,
      link: `/faculty/re-evaluations`,
      type: "REEVALUATION_OUTCOME",
    });
  }

  await logAudit({
    userId: studentId,
    action: "REEVALUATION_REQUESTED",
    entityType: "ReEvaluationRequest",
    entityId: request.id,
    details: { attemptId, examId: attempt.examId, reason },
  });

  return request;
}

/**
 * Faculty review workflow: retains existing marks or revises score with recorded justification.
 */
export async function reviewReEvaluation({
  requestId,
  facultyId,
  facultyRole,
  status,
  revisedScore,
  reviewerRemarks,
}: {
  requestId: string;
  facultyId: string;
  facultyRole: string;
  status: "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "COMPLETED";
  revisedScore?: number | null;
  reviewerRemarks: string;
}) {
  const request = await prisma.reEvaluationRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: {
      attempt: {
        include: { exam: true },
      },
    },
  });

  // Check course ownership
  if (facultyRole !== "ADMIN") {
    const assignment = await prisma.facultyCourseAssignment.findFirst({
      where: {
        courseId: request.courseId,
        facultyId,
      },
    });
    if (!assignment) {
      throw new Error("Forbidden: You are not assigned to instruct this course.");
    }
  }

  const now = new Date();
  let markDiff = 0.0;
  const originalScore = request.originalScore;

  if (status === "APPROVED" || status === "COMPLETED") {
    if (revisedScore !== undefined && revisedScore !== null) {
      // Validate bounds [0, maxMarks]
      const maxMarks = request.attempt.exam.totalMarks;
      const cleanRevised = Math.max(0, Math.min(revisedScore, maxMarks));
      markDiff = parseFloat((cleanRevised - originalScore).toFixed(2));

      const newTotal = cleanRevised;
      const newPercentage = maxMarks > 0 ? parseFloat(((newTotal / maxMarks) * 100).toFixed(1)) : 0;
      const newGrade = calculateLetterGrade(newTotal, request.attempt.exam.passMarks, maxMarks);

      // Update attempt total score and mark difference
      await prisma.examAttempt.update({
        where: { id: request.attemptId },
        data: {
          totalScore: newTotal,
          percentage: newPercentage,
          grade: newGrade,
          resultStatus: "REVISED",
        },
      });
    }
  }

  const updatedRequest = await prisma.reEvaluationRequest.update({
    where: { id: requestId },
    data: {
      status,
      revisedScore: revisedScore !== undefined ? revisedScore : request.revisedScore,
      markDifference: markDiff,
      reviewerId: facultyId,
      reviewerRemarks,
      reviewedAt: now,
    },
  });

  // Notify student of outcome
  await createNotification({
    userId: request.studentId,
    title: `Re-Evaluation Request ${status}`,
    message: `Your re-evaluation request for ${request.attempt.exam.title} was concluded with status ${status}.${
      markDiff !== 0 ? ` (Mark adjustment: ${markDiff > 0 ? "+" : ""}${markDiff} pts)` : ""
    }`,
    link: `/student/results/${request.attemptId}`,
    type: "REEVALUATION_OUTCOME",
  });

  await logAudit({
    userId: facultyId,
    action: `REEVALUATION_${status}`,
    entityType: "ReEvaluationRequest",
    entityId: requestId,
    details: {
      studentId: request.studentId,
      originalScore,
      revisedScore,
      markDifference: markDiff,
      reviewerRemarks,
    },
  });

  return updatedRequest;
}
