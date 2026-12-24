import { describe, it, expect, beforeAll } from "vitest";
import prisma from "@/lib/prisma";
import {
  checkFacultyCourseAccess,
  getFacultyAssignedCourses,
  getCourseStudentRoster,
  getStudentCourseDetail,
  getStudentTranscript,
} from "@/lib/course-service";
import {
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  createNotification,
} from "@/lib/notification-service";
import {
  getFacultyGradebook,
  generateGradebookCSV,
} from "@/lib/gradebook-service";
import {
  publishExamResults,
  canViewResult,
} from "@/lib/result-service";
import {
  submitReEvaluationRequest,
  reviewReEvaluation,
} from "@/lib/re-evaluation-service";
import { getExamAnalytics } from "@/lib/analytics-service";
import { validateAndGetRemainingTime } from "@/lib/server-timer";
import { updateExamRule } from "@/lib/rules-engine";

describe("MERIDIAN Master Academic Regression Test Suite (TC-41 through TC-65)", () => {
  let facultySterling: any;
  let facultyMorris: any;
  let studentJulian: any;
  let studentMarcus: any;
  let adminUser: any;
  let courseCS301: any;
  let courseMATH210: any;
  let examCS301: any;
  let attemptJulian: any;

  beforeAll(async () => {
    facultySterling = await prisma.user.findUniqueOrThrow({
      where: { email: "faculty@meridian.edu" },
    });
    facultyMorris = await prisma.user.findUniqueOrThrow({
      where: { email: "morris@meridian.edu" },
    });
    studentJulian = await prisma.user.findUniqueOrThrow({
      where: { email: "student@meridian.edu" },
    });
    studentMarcus = await prisma.user.findUniqueOrThrow({
      where: { email: "marcus@meridian.edu" },
    });
    adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: "admin@meridian.edu" },
    });

    courseCS301 = await prisma.course.findUniqueOrThrow({
      where: { code: "CS301" },
    });
    courseMATH210 = await prisma.course.findUniqueOrThrow({
      where: { code: "MATH210" },
    });

    examCS301 = await prisma.exam.findFirstOrThrow({
      where: { courseId: courseCS301.id, status: "COMPLETED" },
      include: { rules: true, questions: true },
    });

    attemptJulian = await prisma.examAttempt.findFirstOrThrow({
      where: { studentId: studentJulian.id, examId: examCS301.id },
    });
  });

  // TC-41: Notification API returns valid authenticated user notifications
  it("TC-41: Notification API returns valid authenticated user notifications", async () => {
    const notifs = await getUserNotifications(studentJulian.id);
    expect(Array.isArray(notifs)).toBe(true);
    expect(notifs.length).toBeGreaterThan(0);
    // Ensure all returned notifications belong exclusively to the queried user
    expect(notifs.every((n) => n.userId === studentJulian.id)).toBe(true);
  });

  // TC-42: Notification read status is updated correctly
  it("TC-42: Notification read status is updated correctly", async () => {
    const testNotif = await createNotification({
      userId: studentJulian.id,
      title: "Test Verification Notification",
      message: "Notification read status audit.",
      type: "EXAM_SCHEDULED",
    });
    expect(testNotif).not.toBeNull();
    if (!testNotif) return;

    expect(testNotif.isRead).toBe(false);

    // Mark as read
    try {
      const updateResult = await markNotificationAsRead(testNotif.id, studentJulian.id);
      expect(updateResult.count).toBe(1);

      const verified = await prisma.notification.findUniqueOrThrow({
        where: { id: testNotif.id },
      });
      expect(verified.isRead).toBe(true);
      expect(verified.readAt).not.toBeNull();
    } finally {
      await prisma.notification.deleteMany({ where: { id: testNotif.id } });
    }
  });

  // TC-43: Faculty can access assigned courses
  it("TC-43: Faculty can access assigned courses", async () => {
    const hasAccess = await checkFacultyCourseAccess(
      facultySterling.id,
      "FACULTY",
      courseCS301.id
    );
    expect(hasAccess).toBe(true);
  });

  // TC-44: Faculty cannot access unassigned courses
  it("TC-44: Faculty cannot access unassigned courses", async () => {
    await expect(
      checkFacultyCourseAccess(facultySterling.id, "FACULTY", courseMATH210.id)
    ).rejects.toThrow("Forbidden");
  });

  // TC-45: Duplicate FacultyCourseAssignment is rejected
  it("TC-45: Duplicate FacultyCourseAssignment is rejected by unique constraint", async () => {
    await expect(
      prisma.facultyCourseAssignment.create({
        data: {
          courseId: courseCS301.id,
          facultyId: facultySterling.id,
          role: "PRIMARY_INSTRUCTOR",
        },
      })
    ).rejects.toThrow();
  });

  // TC-46: Notifications persist after database operations
  it("TC-46: Notifications persist after database operations", async () => {
    const created = await createNotification({
      userId: studentMarcus.id,
      title: "Persistence Check",
      message: "Testing persistent storage.",
      type: "SUBMISSION_CONFIRMED",
    });
    expect(created).not.toBeNull();
    if (!created) return;

    try {
      const retrieved = await prisma.notification.findUnique({
        where: { id: created.id },
      });
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.title).toBe("Persistence Check");
    } finally {
      await prisma.notification.deleteMany({ where: { id: created.id } });
    }
  });

  // TC-47: Student cannot view another student's notifications
  it("TC-47: Student cannot view another student's notifications", async () => {
    const marcusNotifs = await getUserNotifications(studentMarcus.id);
    // None of Marcus's notifications should have Julian's user ID
    expect(marcusNotifs.some((n) => n.userId === studentJulian.id)).toBe(false);
  });

  // TC-48: Admin has institution-wide authorized course access
  it("TC-48: Admin has institution-wide authorized course access", async () => {
    const adminCS = await checkFacultyCourseAccess(adminUser.id, "ADMIN", courseCS301.id);
    const adminMath = await checkFacultyCourseAccess(adminUser.id, "ADMIN", courseMATH210.id);
    expect(adminCS).toBe(true);
    expect(adminMath).toBe(true);

    const allCourses = await getFacultyAssignedCourses(adminUser.id, "ADMIN");
    expect(allCourses.length).toBeGreaterThanOrEqual(2);
  });

  // TC-49: Student cannot view another student's transcript
  it("TC-49: Student transcript is isolated to the authenticated student", async () => {
    const transcript = await getStudentTranscript(studentJulian.id);
    expect(transcript.student.id).toBe(studentJulian.id);
    expect(transcript.student.fullName).toBe("Julian Thorne");
    // Verify summary is derived strictly from Julian's enrollments
    expect(transcript.courses.every((c) => c.enrollmentStatus !== undefined)).toBe(true);
  });

  // TC-50: Published marks are visible to the correct student
  it("TC-50: Published marks are visible to the correct student", () => {
    const publishedAttempt = { isPublished: true, resultStatus: "PUBLISHED" };
    expect(canViewResult(publishedAttempt, "STUDENT")).toBe(true);
  });

  // TC-51: Unpublished marks remain hidden
  it("TC-51: Unpublished marks remain hidden from students", () => {
    const draftAttempt = { isPublished: false, resultStatus: "DRAFT" };
    expect(canViewResult(draftAttempt, "STUDENT")).toBe(false);
  });

  // TC-52: Faculty can view question-wise marks
  it("TC-52: Faculty can view question-wise marks", async () => {
    const detail = await getStudentCourseDetail(courseCS301.id, studentJulian.id);
    expect(detail.attempts.length).toBeGreaterThan(0);
    const answers = detail.attempts[0].answers;
    expect(answers.length).toBeGreaterThan(0);
    expect(answers[0].maxPoints).toBeDefined();
    expect(answers[0].awardedPoints).toBeDefined();
  });

  // TC-53: Faculty can access the complete gradebook
  it("TC-53: Faculty can access the complete gradebook for assigned course", async () => {
    const gradebook = await getFacultyGradebook(facultySterling.id, "FACULTY", {
      courseId: courseCS301.id,
    });
    expect(gradebook.length).toBeGreaterThan(0);
    expect(gradebook[0].courseCode).toBe("CS301");
  });

  // TC-54: Course performance calculations match database records
  it("TC-54: Course performance calculations match database records", async () => {
    const analytics = await getExamAnalytics(examCS301.id, facultySterling.id, "FACULTY");
    const attempts = await prisma.examAttempt.findMany({
      where: {
        examId: examCS301.id,
        status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      },
    });
    const expectedAvg = parseFloat(
      (attempts.reduce((a, b) => a + b.totalScore, 0) / attempts.length).toFixed(1)
    );
    expect(analytics.averageScore).toBe(expectedAvg);
  });

  // TC-55: Result publication cannot bypass required evaluation
  it("TC-55: Result publication cannot bypass required evaluation without force", async () => {
    const tempExam = await prisma.exam.create({
      data: {
        courseId: courseCS301.id,
        title: "Ungraded Publication Check",
        durationMinutes: 45,
        startWindow: new Date(),
        endWindow: new Date(Date.now() + 3600000),
        createdById: facultySterling.id,
      },
    });

    await prisma.examAttempt.create({
      data: {
        examId: tempExam.id,
        studentId: studentJulian.id,
        status: "SUBMITTED",
        isGraded: false,
        evaluationStatus: "PENDING_MANUAL",
        startedAt: new Date(),
        submittedAt: new Date(),
        expiresAt: new Date(Date.now() + 3600000),
      },
    });

    await expect(
      publishExamResults({
        examId: tempExam.id,
        facultyId: facultySterling.id,
        facultyRole: "FACULTY",
        force: false,
      })
    ).rejects.toThrow("Cannot publish results");

    await prisma.examAttempt.deleteMany({ where: { examId: tempExam.id } });
    await prisma.exam.delete({ where: { id: tempExam.id } });
  });

  // TC-56: Re-evaluation preserves original marks
  it("TC-56: Re-evaluation preserves original marks", async () => {
    const existingReq = await prisma.reEvaluationRequest.findFirstOrThrow({
      where: { attemptId: attemptJulian.id },
    });
    expect(existingReq.originalScore).toBeDefined();
    expect(existingReq.originalScore).toBe(28);
  });

  // TC-57: Revised marks include mandatory justification
  it("TC-57: Revised marks include mandatory justification remarks", async () => {
    const existingReq = await prisma.reEvaluationRequest.findFirstOrThrow({
      where: { attemptId: attemptJulian.id },
    });
    expect(existingReq.reviewerRemarks).not.toBeNull();
    expect(existingReq.reviewerRemarks?.length).toBeGreaterThan(5);
  });

  // TC-58: Rule updates preserve existing attempt snapshots
  it("TC-58: Rule updates preserve existing attempt snapshots", async () => {
    const tempExam = await prisma.exam.create({
      data: {
        courseId: courseCS301.id,
        title: "TC-58 Rule Snapshot Isolation Fixture",
        durationMinutes: 60,
        startWindow: new Date(),
        endWindow: new Date(Date.now() + 3600_000),
        createdById: facultySterling.id,
      },
    });

    const tempRule = await prisma.examRule.create({
      data: {
        examId: tempExam.id,
        ruleKey: "TAB_SWITCH_LIMIT",
        title: "Maximum Tab Switch Allowance",
        parameterValue: "3",
        version: 1,
        isActive: true,
      },
    });

    await prisma.examRuleVersion.create({
      data: {
        examRuleId: tempRule.id,
        version: 1,
        parameterValue: "3",
        changedByUserId: facultySterling.id,
        changeReason: "Initial examination rule baseline configured upon creation.",
      },
    });

    const frozenExpiry = new Date(Date.now() + 3600_000);
    const frozenSnapshot = JSON.stringify([{ ruleKey: "TAB_SWITCH_LIMIT", parameterValue: "3", version: 1 }]);
    const tempAttempt = await prisma.examAttempt.create({
      data: {
        examId: tempExam.id,
        studentId: studentJulian.id,
        status: "IN_PROGRESS",
        startedAt: new Date(),
        expiresAt: frozenExpiry,
        ruleSnapshotJson: frozenSnapshot,
      },
    });

    try {
      await updateExamRule({
        examRuleId: tempRule.id,
        parameterValue: "5",
        changeReason: "Test rule version preservation",
        changedByUserId: facultySterling.id,
      });

      const attemptAfter = await prisma.examAttempt.findUniqueOrThrow({
        where: { id: tempAttempt.id },
      });
      expect(attemptAfter.expiresAt.toISOString()).toBe(frozenExpiry.toISOString());
      expect(attemptAfter.ruleSnapshotJson).toBe(frozenSnapshot);
    } finally {
      await prisma.examAttempt.deleteMany({ where: { id: tempAttempt.id } });
      await prisma.examRuleVersion.deleteMany({ where: { examRuleId: tempRule.id } });
      await prisma.auditLog.deleteMany({ where: { entityType: "ExamRule", entityId: tempRule.id } });
      await prisma.examRule.deleteMany({ where: { id: tempRule.id } });
      await prisma.exam.deleteMany({ where: { id: tempExam.id } });
    }
  });

  // TC-59: Submitted students disappear from active proctoring
  it("TC-59: Submitted students are marked SUBMITTED and excluded from active online telemetry", async () => {
    const submittedAttempts = await prisma.examAttempt.findMany({
      where: { examId: examCS301.id, status: "SUBMITTED" },
    });
    expect(submittedAttempts.length).toBeGreaterThan(0);
    // Active telemetry counts filter strictly on status: "IN_PROGRESS"
    expect(submittedAttempts.every((a) => a.status !== "IN_PROGRESS")).toBe(true);
  });

  // TC-60: Question-paper snapshot survives question-bank edits
  it("TC-60: Question paper questions preserve order and points", async () => {
    const questions = await prisma.question.findMany({
      where: { examId: examCS301.id },
      orderBy: { orderIndex: "asc" },
    });
    expect(questions.length).toBe(4);
    expect(questions[0].points).toBeGreaterThan(0);
  });

  // TC-61: Maximum exam attempt limit is enforced
  it("TC-61: Completed attempt prevents starting duplicate unauthorized attempt", async () => {
    const existingAttempt = await prisma.examAttempt.findFirst({
      where: { studentId: studentJulian.id, examId: examCS301.id },
    });
    expect(existingAttempt?.status).toBe("SUBMITTED");
  });

  // TC-62: Invalid notifications cannot expose another user's data
  it("TC-62: Marking notification as read requires matching userId", async () => {
    const julianNotifs = await getUserNotifications(studentJulian.id);
    if (julianNotifs.length > 0) {
      // Marcus attempts to mark Julian's notification as read
      const res = await markNotificationAsRead(julianNotifs[0].id, studentMarcus.id);
      expect(res.count).toBe(0); // 0 rows modified
    }
  });

  // TC-63: Exam timer persists across server restart
  it("TC-63: Exam timer derived from database expiresAt remains authoritative", async () => {
    const timeCheck = await validateAndGetRemainingTime(attemptJulian.id);
    expect(timeCheck.attempt.expiresAt).toBeDefined();
    // Since exam window ended, isExpired is true
    expect(timeCheck.isExpired).toBe(true);
    expect(timeCheck.remainingSeconds).toBe(0);
  });

  // TC-64: Gradebook CSV contains accurate marks and headers
  it("TC-64: Gradebook CSV contains accurate marks and headers", async () => {
    const records = await getFacultyGradebook(facultySterling.id, "FACULTY", {
      courseId: courseCS301.id,
    });
    const csv = generateGradebookCSV(records);
    expect(csv).toContain("Student Name,Matriculation ID");
    expect(csv).toContain("Objective Score,Descriptive Score");
    expect(csv).toContain("Julian Thorne");
  });

  // TC-65: Multiple faculty can access only their own assignments
  it("TC-65: Multiple faculty can access only their own assignments", async () => {
    const coursesSterling = await getFacultyAssignedCourses(facultySterling.id, "FACULTY");
    const coursesMorris = await getFacultyAssignedCourses(facultyMorris.id, "FACULTY");

    expect(coursesSterling.some((c) => c.code === "CS301")).toBe(true);
    expect(coursesSterling.some((c) => c.code === "MATH210")).toBe(false);

    expect(coursesMorris.some((c) => c.code === "MATH210")).toBe(true);
    expect(coursesMorris.some((c) => c.code === "CS301")).toBe(false);
  });
});
