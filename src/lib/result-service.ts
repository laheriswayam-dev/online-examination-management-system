import prisma from "./prisma";
import { checkFacultyCourseAccess } from "./course-service";
import { createNotification } from "./notification-service";
import { logAudit } from "./audit";

/**
 * Publishes examination results for an entire examination cohort.
 * Prevents publication if any descriptive submissions remain unevaluated.
 */
export async function publishExamResults({
  examId,
  facultyId,
  facultyRole,
  force = false,
}: {
  examId: string;
  facultyId: string;
  facultyRole: string;
  force?: boolean;
}) {
  const exam = await prisma.exam.findUniqueOrThrow({
    where: { id: examId },
    include: {
      attempts: true,
      course: true,
    },
  });

  // Verify course assignment authorization
  await checkFacultyCourseAccess(facultyId, facultyRole, exam.courseId);

  // Filter eligible completed attempts (SUBMITTED, TIMED_OUT, TERMINATED)
  const eligibleAttempts = exam.attempts.filter(
    (a) =>
      a.status === "SUBMITTED" ||
      a.status === "TIMED_OUT" ||
      a.status === "TERMINATED"
  );

  if (eligibleAttempts.length === 0) {
    throw new Error(
      "Cannot publish results: No eligible completed candidate submissions exist for this examination."
    );
  }

  // Check whether any completed attempts have pending manual evaluation or are ungraded
  const pendingAttempts = eligibleAttempts.filter(
    (a) => a.evaluationStatus === "PENDING_MANUAL" || !a.isGraded
  );

  if (pendingAttempts.length > 0 && !force) {
    throw new Error(
      `Cannot publish results: ${pendingAttempts.length} candidate submission(s) have pending descriptive evaluations.`
    );
  }

  const now = new Date();

  // Transaction: update Exam and all completed Attempts
  await prisma.$transaction([
    prisma.exam.update({
      where: { id: examId },
      data: {
        isResultPublished: true,
        resultsPublishedAt: now,
        resultsPublishedById: facultyId,
      },
    }),
    prisma.examAttempt.updateMany({
      where: {
        examId,
        status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      },
      data: {
        isPublished: true,
        publishedAt: now,
        resultStatus: "PUBLISHED",
      },
    }),
  ]);

  // Dispatch in-app notifications to all students with published results
  for (const attempt of exam.attempts) {
    if (attempt.status === "SUBMITTED" || attempt.status === "TIMED_OUT") {
      await createNotification({
        userId: attempt.studentId,
        title: "Examination Results Certified & Published",
        message: `Official results for ${exam.course.code}: ${exam.title} are now certified and viewable in your transcript portal.`,
        link: `/student/results/${attempt.id}`,
        type: "RESULTS_PUBLISHED",
      });
    }
  }

  await logAudit({
    userId: facultyId,
    action: "RESULTS_PUBLISHED",
    entityType: "Exam",
    entityId: examId,
    details: {
      courseCode: exam.course.code,
      totalAttempts: exam.attempts.length,
      publishedAt: now,
    },
  });

  return { success: true, publishedAt: now, count: exam.attempts.length };
}

/**
 * Reverts results publication to DRAFT status if revisions are required.
 */
export async function unpublishExamResults({
  examId,
  facultyId,
  facultyRole,
}: {
  examId: string;
  facultyId: string;
  facultyRole: string;
}) {
  const exam = await prisma.exam.findUniqueOrThrow({
    where: { id: examId },
  });

  await checkFacultyCourseAccess(facultyId, facultyRole, exam.courseId);

  await prisma.$transaction([
    prisma.exam.update({
      where: { id: examId },
      data: {
        isResultPublished: false,
        resultsPublishedAt: null,
        resultsPublishedById: null,
      },
    }),
    prisma.examAttempt.updateMany({
      where: { examId },
      data: {
        isPublished: false,
        publishedAt: null,
        resultStatus: "DRAFT",
      },
    }),
  ]);

  await logAudit({
    userId: facultyId,
    action: "RESULTS_UNPUBLISHED",
    entityType: "Exam",
    entityId: examId,
  });

  return { success: true };
}

/**
 * Checks if a candidate is permitted to view their results.
 * Faculty and Admins can always view provisional evaluation results.
 * Students can ONLY view results if officially published.
 */
export function canViewResult(
  attempt: {
    isPublished?: boolean;
    resultStatus?: string;
    exam?: { isResultPublished?: boolean } | null;
  },
  userRole: string
): boolean {
  if (userRole === "FACULTY" || userRole === "ADMIN") return true;
  return Boolean(
    attempt.isPublished ||
      attempt.resultStatus === "PUBLISHED" ||
      attempt.resultStatus === "REVISED" ||
      attempt.exam?.isResultPublished
  );
}

export interface StudentAttemptStanding {
  lifecycleStage:
    | "IN_PROGRESS"
    | "PENDING_REVIEW"
    | "IN_GRADING"
    | "EVALUATED_AWAITING_PUBLICATION"
    | "PUBLISHED";
  evaluationStandingLabel: string;
  resultReleaseLabel: string;
  actionLabel: string;
  isResultVisibleToStudent: boolean;
  canLinkToScorecard: boolean;
  canResumeAttempt: boolean;
}

/**
 * Resolves the authoritative student-facing evaluation standing, result release state,
 * score visibility, and contextual action label for an examination attempt.
 */
export function resolveStudentAttemptStanding(attempt: {
  status: string;
  evaluationStatus?: string | null;
  resultStatus?: string | null;
  isGraded?: boolean;
  isPublished?: boolean;
  exam?: { isResultPublished?: boolean } | null;
}): StudentAttemptStanding {
  if (attempt.status === "IN_PROGRESS") {
    return {
      lifecycleStage: "IN_PROGRESS",
      evaluationStandingLabel: "In Session",
      resultReleaseLabel: "Not Submitted",
      actionLabel: "Resume Sitting",
      isResultVisibleToStudent: false,
      canLinkToScorecard: false,
      canResumeAttempt: true,
    };
  }

  const isOfficiallyPublished = Boolean(
    attempt.isPublished ||
      attempt.resultStatus === "PUBLISHED" ||
      attempt.resultStatus === "REVISED" ||
      attempt.exam?.isResultPublished
  );

  if (isOfficiallyPublished) {
    return {
      lifecycleStage: "PUBLISHED",
      evaluationStandingLabel: "PUBLISHED",
      resultReleaseLabel: "Officially Published",
      actionLabel: "View Scorecard",
      isResultVisibleToStudent: true,
      canLinkToScorecard: true,
      canResumeAttempt: false,
    };
  }

  if (attempt.evaluationStatus === "UNDER_REVIEW") {
    return {
      lifecycleStage: "IN_GRADING",
      evaluationStandingLabel: "Evaluation in Progress",
      resultReleaseLabel: "Under Examiner Grading",
      actionLabel: "In Grading",
      isResultVisibleToStudent: false,
      canLinkToScorecard: false,
      canResumeAttempt: false,
    };
  }

  const isEvaluated =
    Boolean(attempt.isGraded) &&
    (attempt.evaluationStatus === "EVALUATED" ||
      attempt.evaluationStatus === "AUTO_GRADED" ||
      attempt.resultStatus === "READY_FOR_PUBLICATION");

  if (isEvaluated) {
    return {
      lifecycleStage: "EVALUATED_AWAITING_PUBLICATION",
      evaluationStandingLabel: "Evaluated — Awaiting Publication",
      resultReleaseLabel: "Withheld Pending Official Release",
      actionLabel: "Awaiting Result Publication",
      isResultVisibleToStudent: false,
      canLinkToScorecard: false,
      canResumeAttempt: false,
    };
  }

  return {
    lifecycleStage: "PENDING_REVIEW",
    evaluationStandingLabel: "Pending Review",
    resultReleaseLabel: "Awaiting Faculty Rubric",
    actionLabel: "Awaiting Evaluation",
    isResultVisibleToStudent: false,
    canLinkToScorecard: false,
    canResumeAttempt: false,
  };
}
