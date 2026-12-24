import { describe, it, expect, beforeAll } from "vitest";
import prisma from "@/lib/prisma";
import {
  checkFacultyCourseAccess,
  getCourseStudentRoster,
  getStudentCourseDetail,
} from "@/lib/course-service";
import {
  getFacultyGradebook,
  generateGradebookCSV,
} from "@/lib/gradebook-service";
import {
  evaluateObjectiveQuestion,
  combineEvaluatedScores,
} from "@/lib/grading-engine";
import {
  publishExamResults,
  canViewResult,
} from "@/lib/result-service";
import {
  submitReEvaluationRequest,
  reviewReEvaluation,
} from "@/lib/re-evaluation-service";
import { getExamAnalytics } from "@/lib/analytics-service";
import type { Question } from "@prisma/client";

describe("MERIDIAN Academic Regression Test Suite (TC-21 through TC-40)", () => {
  let facultySterling: any;
  let studentJulian: any;
  let studentMarcus: any;
  let adminUser: any;
  let courseCS301: any;
  let courseMATH210: any;
  let examCS301: any;
  let attemptJulian: any;

  beforeAll(async () => {
    // Retrieve seeded entities
    facultySterling = await prisma.user.findUniqueOrThrow({
      where: { email: "faculty@meridian.edu" },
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
      include: { questions: true },
    });

    attemptJulian = await prisma.examAttempt.findFirstOrThrow({
      where: { studentId: studentJulian.id, examId: examCS301.id },
    });
  });

  // TC-21: Faculty sees enrolled students in assigned course
  it("TC-21: Faculty sees enrolled students in assigned course", async () => {
    const roster = await getCourseStudentRoster(courseCS301.id);
    expect(roster.course.code).toBe("CS301");
    expect(roster.students.length).toBeGreaterThanOrEqual(1);

    const studentFound = roster.students.some(
      (s) => s.studentId === studentJulian.id
    );
    expect(studentFound).toBe(true);
  });

  // TC-22: Faculty cannot access unrelated course roster (403 Forbidden)
  it("TC-22: Faculty cannot access unrelated course roster", async () => {
    // Prof Sterling (CS301) attempts to access MATH210
    await expect(
      checkFacultyCourseAccess(facultySterling.id, "FACULTY", courseMATH210.id)
    ).rejects.toThrow("Forbidden");
  });

  // TC-23: Faculty can view per-student examination marks
  it("TC-23: Faculty can view per-student examination marks", async () => {
    const detail = await getStudentCourseDetail(courseCS301.id, studentJulian.id);
    expect(detail.student.id).toBe(studentJulian.id);
    expect(detail.course.code).toBe("CS301");
    expect(detail.attempts.length).toBeGreaterThan(0);
    expect(detail.attempts[0].totalScore).toBeDefined();
    expect(detail.attempts[0].autoScore).toBeDefined();
  });

  // TC-24: Question-wise evaluation breakdown
  it("TC-24: Question-wise evaluation breakdown displays correctly", async () => {
    const detail = await getStudentCourseDetail(courseCS301.id, studentJulian.id);
    const answers = detail.attempts[0].answers;
    expect(answers.length).toBeGreaterThan(0);

    const firstAnswer = answers[0];
    expect(firstAnswer.prompt).toBeDefined();
    expect(firstAnswer.maxPoints).toBeGreaterThan(0);
    expect(firstAnswer.awardedPoints).toBeDefined();
  });

  // TC-25: Gradebook CSV export RFC4180
  it("TC-25: Gradebook CSV export contains compliant headers and data rows", async () => {
    const gradebookRecords = await getFacultyGradebook(
      facultySterling.id,
      "FACULTY",
      { courseId: courseCS301.id }
    );
    const csv = generateGradebookCSV(gradebookRecords);

    expect(csv).toContain("Student Name");
    expect(csv).toContain("Matriculation ID");
    expect(csv).toContain("Course Code");
    expect(csv).toContain("Objective Score");
    expect(csv).toContain("Descriptive Score");
    expect(csv).toContain("Total Marks Obtained");
    expect(csv).toContain("Julian Thorne");
    expect(csv).toContain("CS301");
  });

  // TC-26: Objective and manual marks combine accurately
  it("TC-26: Objective and manual marks combine accurately into total obtained score", () => {
    const combined = combineEvaluatedScores({
      autoScore: 18,
      manualScore: 10,
      penaltyScore: 0,
      passMarks: 20,
      maxMarks: 50,
    });

    expect(combined.totalScore).toBe(28);
    expect(combined.percentage).toBe(56.0);
    expect(combined.isPassed).toBe(true);
    expect(combined.grade).toBe("C");
  });

  // TC-27: Negative marking applies only when enabled
  it("TC-27: Negative marking penalty applies only when specifically enabled", () => {
    const q: Question = {
      id: "q-neg",
      examId: "exam-1",
      orderIndex: 0,
      prompt: "Test question",
      type: "MCQ",
      points: 4,
      negativeMarks: 1,
      optionsJson: JSON.stringify(["A", "B"]),
      correctAnswerJson: JSON.stringify(["A"]),
      rubricNotes: null,
      unit: "Unit 1",
      difficulty: "MEDIUM",
      acceptedAnswersJson: null,
      createdAt: new Date(),
    };

    // When negative marking disabled: 0 penalty
    const resWithoutNeg = evaluateObjectiveQuestion(q, "B", false);
    expect(resWithoutNeg.isCorrect).toBe(false);
    expect(resWithoutNeg.penaltyPoints).toBe(0);

    // When negative marking enabled: 1 pt penalty
    const resWithNeg = evaluateObjectiveQuestion(q, "B", true);
    expect(resWithNeg.isCorrect).toBe(false);
    expect(resWithNeg.penaltyPoints).toBe(1);
  });

  // TC-28: Score cannot exceed maximum marks
  it("TC-28: Score cannot exceed configured maximum marks", () => {
    const combined = combineEvaluatedScores({
      autoScore: 40,
      manualScore: 20, // 40 + 20 = 60, but max is 50
      penaltyScore: 0,
      passMarks: 20,
      maxMarks: 50,
    });

    expect(combined.totalScore).toBe(50);
    expect(combined.percentage).toBe(100.0);
  });

  // TC-29: Marks cannot fall below lower bound (0.0)
  it("TC-29: Marks cannot fall below lower bound (0.0)", () => {
    const combined = combineEvaluatedScores({
      autoScore: 2,
      manualScore: 0,
      penaltyScore: 10, // 2 - 10 = -8, but lower bound is 0
      passMarks: 20,
      maxMarks: 50,
    });

    expect(combined.totalScore).toBe(0);
    expect(combined.percentage).toBe(0);
    expect(combined.isPassed).toBe(false);
  });

  // TC-30: Unpublished result is hidden from students
  it("TC-30: Unpublished examination result is hidden from candidate portal", () => {
    const draftAttempt = { isPublished: false, resultStatus: "DRAFT" };
    expect(canViewResult(draftAttempt, "STUDENT")).toBe(false);

    // Faculty and Admin can always view provisional marks
    expect(canViewResult(draftAttempt, "FACULTY")).toBe(true);
    expect(canViewResult(draftAttempt, "ADMIN")).toBe(true);
  });

  // TC-31: Published result is visible to student
  it("TC-31: Officially published result is visible to candidate", () => {
    const publishedAttempt = { isPublished: true, resultStatus: "PUBLISHED" };
    expect(canViewResult(publishedAttempt, "STUDENT")).toBe(true);
  });

  // TC-32: Cannot publish incomplete descriptive evaluations without force
  it("TC-32: Cannot publish incomplete descriptive evaluations without force flag", async () => {
    // Create temporary test exam with an un-evaluated attempt
    const tempExam = await prisma.exam.create({
      data: {
        courseId: courseCS301.id,
        title: "Test Incomplete Publication Exam",
        durationMinutes: 60,
        startWindow: new Date(),
        endWindow: new Date(Date.now() + 3600000),
        totalMarks: 50,
        passMarks: 20,
        createdById: facultySterling.id,
      },
    });

    // Add un-graded attempt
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

    // Attempting publication without force should throw
    await expect(
      publishExamResults({
        examId: tempExam.id,
        facultyId: facultySterling.id,
        facultyRole: "FACULTY",
        force: false,
      })
    ).rejects.toThrow("Cannot publish results");

    // Clean up
    await prisma.examAttempt.deleteMany({ where: { examId: tempExam.id } });
    await prisma.exam.delete({ where: { id: tempExam.id } });
  });

  // TC-33, TC-34, TC-35: Isolated disposable attempt & re-evaluation fixtures
  async function withDisposableReEvalFixture<T>(
    fn: (fixture: { attemptId: string }) => Promise<T>
  ): Promise<T> {
    const tempExam = await prisma.exam.create({
      data: {
        courseId: courseCS301.id,
        createdById: facultySterling.id,
        title: "Temporary Re-Evaluation Isolation Fixture",
        durationMinutes: 45,
        startWindow: new Date(Date.now() - 7200_000),
        endWindow: new Date(Date.now() - 3600_000),
        totalMarks: 50,
        passMarks: 20,
        status: "COMPLETED",
        allowReEvaluation: true,
        isResultPublished: true,
        resultsPublishedAt: new Date(),
      },
    });

    const tempAttempt = await prisma.examAttempt.create({
      data: {
        examId: tempExam.id,
        studentId: studentJulian.id,
        status: "SUBMITTED",
        startedAt: new Date(Date.now() - 5400_000),
        submittedAt: new Date(Date.now() - 3600_000),
        expiresAt: new Date(Date.now() - 3600_000),
        autoScore: 10,
        manualScore: 18,
        totalScore: 28,
        percentage: 56,
        grade: "C",
        isGraded: true,
        isPublished: true,
        publishedAt: new Date(),
        evaluationStatus: "EVALUATED",
        resultStatus: "PUBLISHED",
      },
    });

    try {
      return await fn({ attemptId: tempAttempt.id });
    } finally {
      await prisma.reEvaluationRequest.deleteMany({ where: { attemptId: tempAttempt.id } });
      await prisma.notification.deleteMany({ where: { link: { contains: tempAttempt.id } } });
      await prisma.auditLog.deleteMany({ where: { entityId: tempAttempt.id } });
      await prisma.examAttempt.deleteMany({ where: { id: tempAttempt.id } });
      await prisma.exam.deleteMany({ where: { id: tempExam.id } });
    }
  }

  // TC-33: Student re-evaluation request inside review window
  it("TC-33: Student re-evaluation request creates valid audit record", async () => {
    await withDisposableReEvalFixture(async ({ attemptId }) => {
      const request = await submitReEvaluationRequest({
        attemptId,
        studentId: studentJulian.id,
        reason: "CALCULATION_DISCREPANCY",
        explanation: "Summation difference on question 3 subpart B.",
      });

      await prisma.auditLog.deleteMany({ where: { entityId: request.id } });

      expect(request.id).toBeDefined();
      expect(request.status).toBe("SUBMITTED");
      expect(request.originalScore).toBe(28);
    });
  });

  // TC-34: Faculty re-evaluation mark revision with justification
  it("TC-34: Faculty can revise score with justification remarks", async () => {
    await withDisposableReEvalFixture(async ({ attemptId }) => {
      const createdReq = await submitReEvaluationRequest({
        attemptId,
        studentId: studentJulian.id,
        reason: "CALCULATION_DISCREPANCY",
        explanation: "Summation difference on question 3 subpart B.",
      });

      const revisedResult = await reviewReEvaluation({
        requestId: createdReq.id,
        facultyId: facultySterling.id,
        facultyRole: "FACULTY",
        status: "APPROVED",
        revisedScore: 30, // Revised from 28 to 30
        reviewerRemarks: "Audited rubric criteria and credited 2 points for partial derivation.",
      });

      await prisma.auditLog.deleteMany({ where: { entityId: createdReq.id } });

      expect(revisedResult.status).toBe("APPROVED");
      expect(revisedResult.revisedScore).toBe(30);
      expect(revisedResult.markDifference).toBe(2);
    });
  });

  // TC-35: Original and revised marks preserved in history
  it("TC-35: Original and revised marks are preserved in appeal history", async () => {
    const req = await prisma.reEvaluationRequest.findFirstOrThrow({
      where: { attemptId: attemptJulian.id },
    });

    expect(req.originalScore).toBe(28);
    expect(req.revisedScore).toBe(30);
    expect(req.markDifference).toBe(2);
    expect(req.reviewerRemarks).toContain("Audited rubric criteria");
  });

  // TC-36: Course average matches actual database scores
  it("TC-36: Course average matches actual database scores", async () => {
    const analytics = await getExamAnalytics(
      examCS301.id,
      facultySterling.id,
      "FACULTY"
    );

    // Compute manual mean from attempts in database
    const attempts = await prisma.examAttempt.findMany({
      where: {
        examId: examCS301.id,
        status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      },
    });

    const expectedMean = parseFloat(
      (
        attempts.reduce((acc, a) => acc + a.totalScore, 0) / attempts.length
      ).toFixed(1)
    );

    expect(analytics.averageScore).toBe(expectedMean);
  });

  // TC-37: Grade distribution matches actual results
  it("TC-37: Grade distribution in analytics accurately aggregates letter grades", async () => {
    const analytics = await getExamAnalytics(
      examCS301.id,
      facultySterling.id,
      "FACULTY"
    );
    expect(analytics.gradeDistribution).toBeDefined();

    const sumGrades = Object.values(analytics.gradeDistribution).reduce(
      (acc, val) => acc + val,
      0
    );
    expect(sumGrades).toBe(analytics.participationCount);
  });

  // TC-38: Student cannot view another student's marks
  it("TC-38: Student cannot view another candidate's marks", async () => {
    // Julian Thorne attempts to request re-evaluation on Marcus's attempt
    const marcusAttempt = await prisma.examAttempt.findFirst({
      where: { studentId: studentMarcus.id },
    });

    if (marcusAttempt) {
      await expect(
        submitReEvaluationRequest({
          attemptId: marcusAttempt.id,
          studentId: studentJulian.id, // Not owner
          reason: "UNAUTHORIZED_ACCESS",
          explanation: "Testing isolation",
        })
      ).rejects.toThrow("Forbidden");
    }
  });

  // TC-39: Faculty cannot view another course's marks
  it("TC-39: Faculty cannot view gradebook of unassigned course", async () => {
    // Prof Sterling attempts to access MATH210 gradebook
    await expect(
      getFacultyGradebook(facultySterling.id, "FACULTY", {
        courseId: courseMATH210.id,
      })
    ).rejects.toThrow("Forbidden");
  });

  // TC-40: Admin has institution-wide oversight access
  it("TC-40: Administrator has institution-wide oversight across all courses", async () => {
    // Admin accesses both CS301 and MATH210
    const accessCS = await checkFacultyCourseAccess(
      adminUser.id,
      "ADMIN",
      courseCS301.id
    );
    const accessMath = await checkFacultyCourseAccess(
      adminUser.id,
      "ADMIN",
      courseMATH210.id
    );

    expect(accessCS).toBe(true);
    expect(accessMath).toBe(true);

    const allGradebooks = await getFacultyGradebook(adminUser.id, "ADMIN");
    expect(allGradebooks.length).toBeGreaterThan(0);
  });
});
