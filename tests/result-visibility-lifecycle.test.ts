import { describe, it, expect, beforeAll, vi } from "vitest";
import prisma from "@/lib/prisma";
import { gradeAttempt, combineEvaluatedScores } from "@/lib/grading-engine";
import {
  publishExamResults,
  canViewResult,
  resolveStudentAttemptStanding,
} from "@/lib/result-service";
import { getFacultyGradebook } from "@/lib/gradebook-service";

const mockCurrentUser = vi.hoisted(() => ({
  current: null as null | {
    id: string;
    email: string;
    fullName: string;
    role: "ADMIN" | "FACULTY" | "STUDENT";
    department: string;
    matriculationNumber?: string | null;
  },
}));

vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return {
    ...actual,
    getCurrentUser: vi.fn(async () => mockCurrentUser.current),
  };
});

import { POST as postEvaluationRoute } from "@/app/api/evaluation/[attemptId]/route";
import { GET as getResultRoute } from "@/app/api/results/[attemptId]/route";

describe("Student Examination History & Result Visibility Lifecycle (TC-01 to TC-09)", () => {
  let cs301CourseId: string;
  let profEleanor: { id: string; email: string; fullName: string; role: "FACULTY"; department: string };
  let julianStudent: { id: string; email: string; fullName: string; role: "STUDENT"; department: string };
  let claraStudent: { id: string; email: string; fullName: string; role: "STUDENT"; department: string };

  beforeAll(async () => {
    const cs301 = await prisma.course.findFirstOrThrow({ where: { code: "CS301" } });
    cs301CourseId = cs301.id;

    const eleanor = await prisma.user.findFirstOrThrow({ where: { email: "faculty@meridian.edu" } });
    const julian = await prisma.user.findFirstOrThrow({ where: { email: "student@meridian.edu" } });
    const clara = await prisma.user.findFirstOrThrow({ where: { email: "student2@meridian.edu" } });

    profEleanor = {
      id: eleanor.id,
      email: eleanor.email,
      fullName: eleanor.fullName,
      role: "FACULTY",
      department: eleanor.department || "CSE",
    };
    julianStudent = {
      id: julian.id,
      email: julian.email,
      fullName: julian.fullName,
      role: "STUDENT",
      department: julian.department || "CSE",
    };
    claraStudent = {
      id: clara.id,
      email: clara.email,
      fullName: clara.fullName,
      role: "STUDENT",
      department: clara.department || "CSE",
    };
  });

  async function withDisposableEvaluationFixture<T>(
    fn: (fixture: {
      examId: string;
      attemptId: string;
      mcqQuestionId: string;
      tfQuestionId: string;
      essayQuestionId: string | null;
    }) => Promise<T>,
    options?: { includeEssay?: boolean }
  ): Promise<T> {
    const includeEssay = options?.includeEssay ?? true;
    const now = Date.now();
    const totalMarks = includeEssay ? 40 : 20;
    const passMarks = includeEssay ? 16 : 8;

    const tempExam = await prisma.exam.create({
      data: {
        courseId: cs301CourseId,
        createdById: profEleanor.id,
        title: "Disposable Result Visibility Fixture Exam",
        description: "Temporary exam for testing student history states and grading consistency",
        durationMinutes: 45,
        startWindow: new Date(now - 3600_000),
        endWindow: new Date(now + 3600_000),
        totalMarks,
        passMarks,
        status: "COMPLETED",
      },
    });

    const mcqQ = await prisma.question.create({
      data: {
        examId: tempExam.id,
        prompt: "Which RPC initiates leader election in Raft?",
        type: "MCQ",
        optionsJson: JSON.stringify(["RequestVote", "AppendEntries", "InstallSnapshot", "Heartbeat"]),
        correctAnswerJson: JSON.stringify("RequestVote"),
        points: 10,
        unit: "Unit 1",
        difficulty: "EASY",
        orderIndex: 1,
      },
    });

    const tfQ = await prisma.question.create({
      data: {
        examId: tempExam.id,
        prompt: "A Raft cluster of 5 nodes can tolerate up to 2 simultaneous crash failures.",
        type: "TRUE_FALSE",
        optionsJson: JSON.stringify(["True", "False"]),
        correctAnswerJson: JSON.stringify("True"),
        points: 10,
        unit: "Unit 1",
        difficulty: "EASY",
        orderIndex: 2,
      },
    });

    let essayQuestionId: string | null = null;
    if (includeEssay) {
      const essayQ = await prisma.question.create({
        data: {
          examId: tempExam.id,
          prompt: "Explain why Raft requires a leader to commit an entry from its current term before older entries are committed.",
          type: "ESSAY",
          points: 20,
          unit: "Unit 2",
          difficulty: "HARD",
          rubricNotes: "Award 10 pts for Figure 8 anomaly analysis and 10 pts for majority overlap proof.",
          orderIndex: 3,
        },
      });
      essayQuestionId = essayQ.id;
    }

    const tempAttempt = await prisma.examAttempt.create({
      data: {
        examId: tempExam.id,
        studentId: julianStudent.id,
        status: "SUBMITTED",
        startedAt: new Date(now - 1800_000),
        submittedAt: new Date(now - 300_000),
        expiresAt: new Date(now + 1800_000),
      },
    });

    await prisma.answer.createMany({
      data: [
        {
          attemptId: tempAttempt.id,
          questionId: mcqQ.id,
          responseValue: "RequestVote",
        },
        {
          attemptId: tempAttempt.id,
          questionId: tfQ.id,
          responseValue: "True",
        },
        ...(essayQuestionId
          ? [
              {
                attemptId: tempAttempt.id,
                questionId: essayQuestionId,
                responseValue:
                  "Replicating entries from earlier terms alone can be overwritten if a leader crashes before committing an entry from its own term across a majority quorum.",
              },
            ]
          : []),
      ],
    });

    try {
      return await fn({
        examId: tempExam.id,
        attemptId: tempAttempt.id,
        mcqQuestionId: mcqQ.id,
        tfQuestionId: tfQ.id,
        essayQuestionId,
      });
    } finally {
      await prisma.answer.deleteMany({ where: { attemptId: tempAttempt.id } });
      await prisma.proctorTelemetryEvent.deleteMany({ where: { attemptId: tempAttempt.id } });
      await prisma.reEvaluationRequest.deleteMany({ where: { attemptId: tempAttempt.id } });
      await prisma.notification.deleteMany({
        where: {
          OR: [{ link: { contains: tempAttempt.id } }, { link: { contains: tempExam.id } }],
        },
      });
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: [tempAttempt.id, tempExam.id] } },
      });
      await prisma.examAttempt.deleteMany({ where: { examId: tempExam.id } });
      await prisma.question.deleteMany({ where: { examId: tempExam.id } });
      await prisma.exam.deleteMany({ where: { id: tempExam.id } });
    }
  }

  it("TC-01: Submitted attempt awaiting descriptive evaluation resolves to 'Pending Review' & 'Awaiting Evaluation'", async () => {
    await withDisposableEvaluationFixture(async ({ attemptId }) => {
      const graded = await gradeAttempt(attemptId);
      const attemptWithExam = await prisma.examAttempt.findUniqueOrThrow({
        where: { id: attemptId },
        include: { exam: true },
      });

      expect(graded.autoScore).toBe(20);
      expect(graded.isGraded).toBe(false);
      expect(graded.evaluationStatus).toBe("PENDING_MANUAL");
      expect(graded.resultStatus).toBe("DRAFT");

      const standing = resolveStudentAttemptStanding(attemptWithExam);
      expect(standing.lifecycleStage).toBe("PENDING_REVIEW");
      expect(standing.evaluationStandingLabel).toBe("Pending Review");
      expect(standing.actionLabel).toBe("Awaiting Evaluation");
      expect(standing.isResultVisibleToStudent).toBe(false);
      expect(standing.canLinkToScorecard).toBe(false);
    });
  });

  it("TC-02: Evaluation complete but results unpublished resolves to 'Evaluated — Awaiting Publication' & withholds official score", async () => {
    await withDisposableEvaluationFixture(
      async ({ attemptId, mcqQuestionId, tfQuestionId, essayQuestionId }) => {
        await gradeAttempt(attemptId);

        mockCurrentUser.current = profEleanor;
        const evalReq = new Request(`http://localhost:3000/api/evaluation/${attemptId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId,
            questionEvaluations: [
              { questionId: mcqQuestionId, awardedPoints: 10, feedbackText: "Correct" },
              { questionId: tfQuestionId, awardedPoints: 10, feedbackText: "Correct" },
              { questionId: essayQuestionId!, awardedPoints: 16, feedbackText: "Strong analysis" },
            ],
            overallFeedback: "Well reasoned distributed consensus analysis.",
          }),
        });

        const evalRes = await postEvaluationRoute(evalReq, {
          params: Promise.resolve({ attemptId }),
        });
        expect(evalRes.status).toBe(200);

        const attemptAfterEval = await prisma.examAttempt.findUniqueOrThrow({
          where: { id: attemptId },
          include: { exam: true },
        });

        expect(attemptAfterEval.isGraded).toBe(true);
        expect(attemptAfterEval.evaluationStatus).toBe("EVALUATED");
        expect(attemptAfterEval.resultStatus).toBe("READY_FOR_PUBLICATION");
        expect(attemptAfterEval.isPublished).toBe(false);
        expect(attemptAfterEval.totalScore).toBe(36);

        const standing = resolveStudentAttemptStanding(attemptAfterEval);
        expect(standing.lifecycleStage).toBe("EVALUATED_AWAITING_PUBLICATION");
        expect(standing.evaluationStandingLabel).toBe("Evaluated — Awaiting Publication");
        expect(standing.actionLabel).toBe("Awaiting Result Publication");
        expect(standing.isResultVisibleToStudent).toBe(false);
        expect(standing.canLinkToScorecard).toBe(false);
        expect(canViewResult(attemptAfterEval, "STUDENT")).toBe(false);

        // Student calling GET /api/results/[attemptId] before official publication receives 403
        mockCurrentUser.current = julianStudent;
        const studentResultRes = await getResultRoute(
          new Request(`http://localhost:3000/api/results/${attemptId}`),
          { params: Promise.resolve({ attemptId }) }
        );
        expect(studentResultRes.status).toBe(403);
      }
    );
  });

  it("TC-03: Official results published exposes marks, percentage, grade, and 'View Scorecard' link to student", async () => {
    await withDisposableEvaluationFixture(
      async ({ examId, attemptId, mcqQuestionId, tfQuestionId, essayQuestionId }) => {
        await gradeAttempt(attemptId);

        mockCurrentUser.current = profEleanor;
        await postEvaluationRoute(
          new Request(`http://localhost:3000/api/evaluation/${attemptId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId,
              questionEvaluations: [
                { questionId: mcqQuestionId, awardedPoints: 10 },
                { questionId: tfQuestionId, awardedPoints: 10 },
                { questionId: essayQuestionId!, awardedPoints: 16 },
              ],
            }),
          }),
          { params: Promise.resolve({ attemptId }) }
        );

        await publishExamResults({
          examId,
          facultyId: profEleanor.id,
          facultyRole: "FACULTY",
        });

        const publishedAttempt = await prisma.examAttempt.findUniqueOrThrow({
          where: { id: attemptId },
          include: { exam: true },
        });

        const standing = resolveStudentAttemptStanding(publishedAttempt);
        expect(standing.lifecycleStage).toBe("PUBLISHED");
        expect(standing.evaluationStandingLabel).toBe("PUBLISHED");
        expect(standing.actionLabel).toBe("View Scorecard");
        expect(standing.isResultVisibleToStudent).toBe(true);
        expect(standing.canLinkToScorecard).toBe(true);
        expect(publishedAttempt.totalScore).toBe(36);
        expect(publishedAttempt.percentage).toBe(90);
        expect(publishedAttempt.grade).toBe("A+");

        mockCurrentUser.current = julianStudent;
        const res = await getResultRoute(
          new Request(`http://localhost:3000/api/results/${attemptId}`),
          { params: Promise.resolve({ attemptId }) }
        );
        const data = await res.json();
        expect(res.status).toBe(200);
        expect(data.result.totalScore).toBe(36);
        expect(data.result.exam.totalMarks).toBe(40);
        expect(data.result.grade).toBe("A+");
      }
    );
  });

  it("TC-04: Objective-only evaluation calculates automatic score and transitions directly to Evaluated — Awaiting Publication", async () => {
    await withDisposableEvaluationFixture(
      async ({ attemptId }) => {
        const graded = await gradeAttempt(attemptId);
        expect(graded.autoScore).toBe(20);
        expect(graded.manualScore).toBe(0);
        expect(graded.totalScore).toBe(20);
        expect(graded.percentage).toBe(100);
        expect(graded.grade).toBe("A+");
        expect(graded.isGraded).toBe(true);
        expect(graded.evaluationStatus).toBe("AUTO_GRADED");
        expect(graded.resultStatus).toBe("READY_FOR_PUBLICATION");

        const attemptWithExam = await prisma.examAttempt.findUniqueOrThrow({
          where: { id: attemptId },
          include: { exam: true },
        });
        const standing = resolveStudentAttemptStanding(attemptWithExam);
        expect(standing.lifecycleStage).toBe("EVALUATED_AWAITING_PUBLICATION");
        expect(standing.evaluationStandingLabel).toBe("Evaluated — Awaiting Publication");
        expect(standing.actionLabel).toBe("Awaiting Result Publication");
      },
      { includeEssay: false }
    );
  });

  it("TC-05: Objective + descriptive evaluation combines scores exactly once without double-counting autoScore", async () => {
    await withDisposableEvaluationFixture(
      async ({ attemptId, mcqQuestionId, tfQuestionId, essayQuestionId }) => {
        const autoGraded = await gradeAttempt(attemptId);
        expect(autoGraded.autoScore).toBe(20);

        mockCurrentUser.current = profEleanor;
        const evalRes = await postEvaluationRoute(
          new Request(`http://localhost:3000/api/evaluation/${attemptId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId,
              questionEvaluations: [
                { questionId: mcqQuestionId, awardedPoints: 10 },
                { questionId: tfQuestionId, awardedPoints: 10 },
                { questionId: essayQuestionId!, awardedPoints: 15 },
              ],
            }),
          }),
          { params: Promise.resolve({ attemptId }) }
        );
        const evalData = await evalRes.json();

        expect(evalRes.status).toBe(200);
        expect(evalData.attempt.autoScore).toBe(20);
        expect(evalData.attempt.manualScore).toBe(15);
        // 20 + 15 = 35 (NOT 20 + 35 = 55)
        expect(evalData.attempt.totalScore).toBe(35);
        expect(evalData.attempt.percentage).toBe(87.5);
        expect(evalData.attempt.grade).toBe("A+");
      }
    );
  });

  it("TC-06: Pending descriptive evaluation blocks official result publication", async () => {
    await withDisposableEvaluationFixture(async ({ examId, attemptId }) => {
      await gradeAttempt(attemptId);

      await expect(
        publishExamResults({
          examId,
          facultyId: profEleanor.id,
          facultyRole: "FACULTY",
          force: false,
        })
      ).rejects.toThrow(/pending descriptive evaluations/i);
    });
  });

  it("TC-07: Another student accessing this student's scorecard receives HTTP 403", async () => {
    await withDisposableEvaluationFixture(
      async ({ examId, attemptId }) => {
        await gradeAttempt(attemptId);
        await publishExamResults({
          examId,
          facultyId: profEleanor.id,
          facultyRole: "FACULTY",
        });

        mockCurrentUser.current = claraStudent;
        const res = await getResultRoute(
          new Request(`http://localhost:3000/api/results/${attemptId}`),
          { params: Promise.resolve({ attemptId }) }
        );
        expect(res.status).toBe(403);
      },
      { includeEssay: false }
    );
  });

  it("TC-08: Awarded marks exceeding maximum question marks are rejected with HTTP 400", async () => {
    await withDisposableEvaluationFixture(
      async ({ attemptId, mcqQuestionId, tfQuestionId, essayQuestionId }) => {
        await gradeAttempt(attemptId);

        mockCurrentUser.current = profEleanor;
        // Essay max is 20 points; try awarding 25 points
        const res = await postEvaluationRoute(
          new Request(`http://localhost:3000/api/evaluation/${attemptId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId,
              questionEvaluations: [
                { questionId: mcqQuestionId, awardedPoints: 10 },
                { questionId: tfQuestionId, awardedPoints: 10 },
                { questionId: essayQuestionId!, awardedPoints: 25 },
              ],
            }),
          }),
          { params: Promise.resolve({ attemptId }) }
        );
        const data = await res.json();

        expect(res.status).toBe(400);
        expect(data.error).toMatch(/cannot exceed maximum question marks/i);
      }
    );
  });

  it("TC-09: Gradebook, Student History standing, and Student Scorecard report identical final marks, percentage, and grade", async () => {
    await withDisposableEvaluationFixture(
      async ({ examId, attemptId, mcqQuestionId, tfQuestionId, essayQuestionId }) => {
        await gradeAttempt(attemptId);

        mockCurrentUser.current = profEleanor;
        await postEvaluationRoute(
          new Request(`http://localhost:3000/api/evaluation/${attemptId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId,
              questionEvaluations: [
                { questionId: mcqQuestionId, awardedPoints: 10 },
                { questionId: tfQuestionId, awardedPoints: 10 },
                { questionId: essayQuestionId!, awardedPoints: 14 },
              ],
            }),
          }),
          { params: Promise.resolve({ attemptId }) }
        );

        await publishExamResults({
          examId,
          facultyId: profEleanor.id,
          facultyRole: "FACULTY",
        });

        // 1. Database & Student History record
        const dbAttempt = await prisma.examAttempt.findUniqueOrThrow({
          where: { id: attemptId },
          include: { exam: true },
        });

        // 2. Faculty Gradebook record
        const gradebook = await getFacultyGradebook(profEleanor.id, "FACULTY", { examId });
        const gbRow = gradebook.find((r) => r.attemptId === attemptId);
        expect(gbRow).toBeDefined();

        // 3. Student Scorecard API response
        mockCurrentUser.current = julianStudent;
        const scRes = await getResultRoute(
          new Request(`http://localhost:3000/api/results/${attemptId}`),
          { params: Promise.resolve({ attemptId }) }
        );
        const scData = await scRes.json();

        // Verify all three sources match: 10 + 10 + 14 = 34 / 40 (85.0%, A+)
        expect(dbAttempt.totalScore).toBe(34);
        expect(gbRow.totalObtained).toBe(34);
        expect(scData.result.totalScore).toBe(34);

        expect(dbAttempt.percentage).toBe(85);
        expect(gbRow.percentage).toBe(85);
        expect(Number(scData.result.percentage)).toBe(85);

        expect(dbAttempt.grade).toBe("A+");
        expect(gbRow.grade).toBe("A+");
        expect(scData.result.grade).toBe("A+");
      }
    );
  });
});
