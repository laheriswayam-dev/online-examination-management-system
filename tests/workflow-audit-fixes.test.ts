import { describe, it, expect, beforeAll } from "vitest";
import prisma from "@/lib/prisma";
import { publishExamResults } from "@/lib/result-service";
import { checkAttemptRuleViolations } from "@/lib/rules-engine";
import { gradeAttempt, combineEvaluatedScores } from "@/lib/grading-engine";
import { validateExamAgainstBlueprint } from "@/lib/blueprint-service";

describe("Workflow Audit Regression Suite (Isolated Disposable Fixtures)", () => {
  let courseId: string;
  let facultyId: string;
  let studentId: string;

  beforeAll(async () => {
    const seededExam = await prisma.exam.findFirstOrThrow({
      select: { courseId: true, createdById: true },
    });
    const seededStudent = await prisma.user.findFirstOrThrow({
      where: { role: "STUDENT" },
      select: { id: true },
    });
    courseId = seededExam.courseId;
    facultyId = seededExam.createdById;
    studentId = seededStudent.id;
  });

  async function withDisposableExamFixture<T>(
    fn: (fixture: { examId: string; courseId: string; facultyId: string; studentId: string }) => Promise<T>
  ): Promise<T> {
    const now = Date.now();
    const tempExam = await prisma.exam.create({
      data: {
        courseId,
        createdById: facultyId,
        title: "Temporary Workflow Audit Fixture Exam",
        description: "Disposable exam for verifying publishing, grading, and rule snapshots",
        durationMinutes: 45,
        startWindow: new Date(now - 1800_000),
        endWindow: new Date(now + 3600_000),
        totalMarks: 0,
        passMarks: 10,
        status: "DRAFT",
      },
    });

    try {
      return await fn({
        examId: tempExam.id,
        courseId,
        facultyId,
        studentId,
      });
    } finally {
      const attempts = await prisma.examAttempt.findMany({
        where: { examId: tempExam.id },
        select: { id: true },
      });
      const attemptIds = attempts.map((a) => a.id);

      if (attemptIds.length > 0) {
        await prisma.answer.deleteMany({
          where: { attemptId: { in: attemptIds } },
        });
        await prisma.proctorTelemetryEvent.deleteMany({
          where: { attemptId: { in: attemptIds } },
        });
        await prisma.reEvaluationRequest.deleteMany({
          where: { attemptId: { in: attemptIds } },
        });
      }

      await prisma.examAttempt.deleteMany({
        where: { examId: tempExam.id },
      });
      await prisma.question.deleteMany({
        where: { examId: tempExam.id },
      });
      const rules = await prisma.examRule.findMany({
        where: { examId: tempExam.id },
        select: { id: true },
      });
      if (rules.length > 0) {
        await prisma.examRuleVersion.deleteMany({
          where: { examRuleId: { in: rules.map((r) => r.id) } },
        });
        await prisma.examRule.deleteMany({
          where: { examId: tempExam.id },
        });
      }
      await prisma.auditLog.deleteMany({
        where: { entityId: tempExam.id },
      });
      await prisma.notification.deleteMany({
        where: { link: { contains: tempExam.id } },
      });
      await prisma.exam.deleteMany({
        where: { id: tempExam.id },
      });
    }
  }

  it("blocks result publication when an exam has zero eligible completed submissions", async () => {
    await withDisposableExamFixture(async ({ examId, facultyId }) => {
      await expect(
        publishExamResults({
          examId,
          facultyId,
          facultyRole: "FACULTY",
          force: false,
        })
      ).rejects.toThrow(/No eligible completed candidate submissions exist/i);

      // Even if force=true is passed, zero submissions must still be blocked
      await expect(
        publishExamResults({
          examId,
          facultyId,
          facultyRole: "FACULTY",
          force: true,
        })
      ).rejects.toThrow(/No eligible completed candidate submissions exist/i);
    });
  });

  it("blocks result publication when a TIMED_OUT submission remains ungraded", async () => {
    await withDisposableExamFixture(async ({ examId, facultyId, studentId }) => {
      await prisma.examAttempt.create({
        data: {
          examId,
          studentId,
          status: "TIMED_OUT",
          expiresAt: new Date(Date.now() - 60_000),
          isGraded: false,
          evaluationStatus: "PENDING_MANUAL",
          resultStatus: "DRAFT",
        },
      });

      await expect(
        publishExamResults({
          examId,
          facultyId,
          facultyRole: "FACULTY",
          force: false,
        })
      ).rejects.toThrow(/pending descriptive evaluations/i);
    });
  });

  it("validates question paper publication requirements (questions, marks, blueprint, transition)", async () => {
    await withDisposableExamFixture(async ({ examId }) => {
      const draftExamEmpty = await prisma.exam.findUniqueOrThrow({
        where: { id: examId },
        include: { questions: true },
      });

      // 0 questions -> not ready for publication
      expect(draftExamEmpty.status).toBe("DRAFT");
      expect(draftExamEmpty.questions.length).toBe(0);

      // Add 1 TRUE_FALSE question and 1 ESSAY question
      await prisma.question.create({
        data: {
          examId,
          prompt: "Raft consensus guarantees safety under asynchronous network partitions.",
          type: "TRUE_FALSE",
          optionsJson: JSON.stringify(["True", "False"]),
          correctAnswerJson: JSON.stringify("True"),
          points: 10,
          unit: "Unit 1",
          difficulty: "EASY",
          orderIndex: 1,
        },
      });

      await prisma.question.create({
        data: {
          examId,
          prompt: "Explain Leader Completeness in Raft.",
          type: "ESSAY",
          points: 15,
          unit: "Unit 1",
          difficulty: "MEDIUM",
          orderIndex: 2,
        },
      });

      const updatedExam = await prisma.exam.update({
        where: { id: examId },
        data: { totalMarks: 25, passMarks: 10 },
        include: { questions: true },
      });

      const blueprintValidation = await validateExamAgainstBlueprint(examId);

      expect(blueprintValidation.isCompliant).toBe(true);
      expect(updatedExam.questions.length).toBe(2);
      expect(updatedExam.totalMarks).toBe(25);
      expect(updatedExam.passMarks).toBeLessThanOrEqual(updatedExam.totalMarks);

      // Transition DRAFT -> SCHEDULED
      const publishedPaper = await prisma.exam.update({
        where: { id: examId },
        data: { status: "SCHEDULED" },
      });
      expect(publishedPaper.status).toBe("SCHEDULED");
    });
  });

  it("auto-grades TRUE_FALSE objective items and combines essay scores without double-counting autoScore", async () => {
    await withDisposableExamFixture(async ({ examId, studentId }) => {
      const tfQ = await prisma.question.create({
        data: {
          examId,
          prompt: "Two-phase commit is a non-blocking atomic commitment protocol.",
          type: "TRUE_FALSE",
          optionsJson: JSON.stringify(["True", "False"]),
          correctAnswerJson: JSON.stringify("False"),
          points: 10,
          orderIndex: 1,
        },
      });

      const essayQ = await prisma.question.create({
        data: {
          examId,
          prompt: "Compare 2PC and 3PC failure recovery.",
          type: "ESSAY",
          points: 20,
          orderIndex: 2,
        },
      });

      await prisma.exam.update({
        where: { id: examId },
        data: { totalMarks: 30, passMarks: 12 },
      });

      const attempt = await prisma.examAttempt.create({
        data: {
          examId,
          studentId,
          status: "SUBMITTED",
          submittedAt: new Date(),
          expiresAt: new Date(Date.now() + 1800_000),
        },
      });

      await prisma.answer.createMany({
        data: [
          {
            attemptId: attempt.id,
            questionId: tfQ.id,
            responseValue: "False",
          },
          {
            attemptId: attempt.id,
            questionId: essayQ.id,
            responseValue: "2PC blocks when coordinator crashes; 3PC adds pre-commit phase.",
          },
        ],
      });

      const graded = await gradeAttempt(attempt.id);
      expect(graded.autoScore).toBe(10);
      expect(graded.evaluationStatus).toBe("PENDING_MANUAL");
      expect(graded.isGraded).toBe(false);

      // Simulate faculty grading essay (18/20) while keeping objective at 10/10
      // Verify combineEvaluatedScores does not double-count autoScore (10 + 18 = 28, NOT 10 + 28 = 38)
      const combined = combineEvaluatedScores({
        autoScore: graded.autoScore,
        manualScore: 18,
        penaltyScore: graded.penaltyScore,
        passMarks: 12,
        maxMarks: 30,
      });
      expect(combined.rawTotal).toBe(28);
      expect(combined.totalScore).toBe(28);
      expect(combined.grade).toBe("A+");
    });
  });

  it("enforces frozen ruleSnapshotJson on active attempts even if exam rules are modified later", async () => {
    await withDisposableExamFixture(async ({ examId, studentId }) => {
      const rule = await prisma.examRule.create({
        data: {
          examId,
          ruleKey: "TAB_SWITCH_LIMIT",
          title: "Maximum Tab Switch Allowance",
          description: "Limit tab switches",
          parameterValue: "5",
          version: 1,
          isActive: true,
        },
      });

      // Attempt starts with frozen snapshot limit = 5
      const attempt = await prisma.examAttempt.create({
        data: {
          examId,
          studentId,
          status: "IN_PROGRESS",
          expiresAt: new Date(Date.now() + 1800_000),
          ruleSnapshotJson: JSON.stringify([
            {
              id: rule.id,
              ruleKey: "TAB_SWITCH_LIMIT",
              title: rule.title,
              parameterValue: "5",
              version: 1,
              isActive: true,
            },
          ]),
        },
      });

      // Log 4 TAB_SWITCH telemetry events
      await prisma.proctorTelemetryEvent.createMany({
        data: Array.from({ length: 4 }, (_, i) => ({
          attemptId: attempt.id,
          eventType: "TAB_SWITCH",
          detailsJson: JSON.stringify({ message: `Tab switch #${i + 1}` }),
        })),
      });

      // Mid-exam, faculty lowers exam rule to 2
      await prisma.examRule.update({
        where: { id: rule.id },
        data: { parameterValue: "2", version: 2 },
      });

      // Attempt with 4 tab switches must respect frozen snapshot (5) and NOT be exceeded
      const check4 = await checkAttemptRuleViolations(attempt.id);
      expect(check4.tabSwitchLimit).toBe(5);
      expect(check4.tabSwitchCount).toBe(4);
      expect(check4.isTabLimitExceeded).toBe(false);

      // When 5th TAB_SWITCH occurs, it triggers the frozen limit
      await prisma.proctorTelemetryEvent.create({
        data: {
          attemptId: attempt.id,
          eventType: "TAB_SWITCH",
          detailsJson: JSON.stringify({ message: "Tab switch #5" }),
        },
      });

      const check5 = await checkAttemptRuleViolations(attempt.id);
      expect(check5.tabSwitchLimit).toBe(5);
      expect(check5.tabSwitchCount).toBe(5);
      expect(check5.isTabLimitExceeded).toBe(true);
    });
  });
});
