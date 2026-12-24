import { describe, it, expect, beforeAll, vi } from "vitest";
import prisma from "@/lib/prisma";
import {
  parseIstDateTimeToUtc,
  getIstDateTimeParts,
  formatIstScheduleWindow,
  resolveStudentExamWindowState,
} from "@/lib/schedule-utils";

// Mock getCurrentUser so we can invoke Next.js App Router route handlers directly
// with deterministic session identities (Faculty, Enrolled Student, Unenrolled Student, Unassigned Faculty).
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

import {
  GET as getExamRoute,
  PUT as putExamRoute,
  DELETE as deleteExamRoute,
} from "@/app/api/exams/[id]/route";
import { GET as getExamQuestionsRoute } from "@/app/api/exams/[id]/questions/route";
import { GET as getExamsListRoute } from "@/app/api/exams/route";
import { POST as startAttemptRoute } from "@/app/api/student/attempts/start/route";

describe("Question Paper Lifecycle, Student Visibility, Scheduling & Safe Deletion (TC-01 to TC-12)", () => {
  let cs301CourseId: string;
  let math210CourseId: string;
  let profEleanor: { id: string; email: string; fullName: string; role: "FACULTY"; department: string };
  let drMorris: { id: string; email: string; fullName: string; role: "FACULTY"; department: string };
  let julianStudent: { id: string; email: string; fullName: string; role: "STUDENT"; department: string };
  let rohanStudent: { id: string; email: string; fullName: string; role: "STUDENT"; department: string };

  beforeAll(async () => {
    const cs301 = await prisma.course.findFirstOrThrow({ where: { code: "CS301" } });
    const math210 = await prisma.course.findFirstOrThrow({ where: { code: "MATH210" } });
    cs301CourseId = cs301.id;
    math210CourseId = math210.id;

    const eleanor = await prisma.user.findFirstOrThrow({ where: { email: "faculty@meridian.edu" } });
    const morris = await prisma.user.findFirstOrThrow({ where: { email: "morris@meridian.edu" } });
    const julian = await prisma.user.findFirstOrThrow({ where: { email: "student@meridian.edu" } });
    const rohan = await prisma.user.findFirstOrThrow({ where: { email: "rohan.mehta@meridian.edu" } });

    profEleanor = {
      id: eleanor.id,
      email: eleanor.email,
      fullName: eleanor.fullName,
      role: "FACULTY",
      department: eleanor.department || "CSE",
    };
    drMorris = {
      id: morris.id,
      email: morris.email,
      fullName: morris.fullName,
      role: "FACULTY",
      department: morris.department || "Mathematics",
    };
    julianStudent = {
      id: julian.id,
      email: julian.email,
      fullName: julian.fullName,
      role: "STUDENT",
      department: julian.department || "CSE",
    };
    rohanStudent = {
      id: rohan.id,
      email: rohan.email,
      fullName: rohan.fullName,
      role: "STUDENT",
      department: rohan.department || "Mathematics",
    };
  });

  async function withDisposableDraftPaper<T>(
    fn: (fixture: { examId: string; questionId: string }) => Promise<T>,
    options?: { withQuestion?: boolean }
  ): Promise<T> {
    const withQuestion = options?.withQuestion ?? true;
    const now = Date.now();
    const tempExam = await prisma.exam.create({
      data: {
        courseId: cs301CourseId,
        createdById: profEleanor.id,
        title: "Disposable CS301 Paper Lifecycle Fixture",
        description: "Temporary paper for testing scheduling, visibility, and deletion",
        durationMinutes: 45,
        startWindow: new Date(now + 3600_000),
        endWindow: new Date(now + 7200_000),
        totalMarks: withQuestion ? 20 : 0,
        passMarks: 10,
        status: "DRAFT",
      },
    });

    let questionId = "";
    if (withQuestion) {
      const q = await prisma.question.create({
        data: {
          examId: tempExam.id,
          prompt: "In Raft consensus, which RPC is used by the leader to replicate log entries?",
          type: "MCQ",
          optionsJson: JSON.stringify(["RequestVote", "AppendEntries", "InstallSnapshot", "Propose"]),
          correctAnswerJson: JSON.stringify("AppendEntries"),
          points: 20,
          unit: "Unit 1: Consensus",
          difficulty: "MEDIUM",
          orderIndex: 1,
        },
      });
      questionId = q.id;
    }

    try {
      return await fn({ examId: tempExam.id, questionId });
    } finally {
      const attempts = await prisma.examAttempt.findMany({
        where: { examId: tempExam.id },
        select: { id: true },
      });
      const attemptIds = attempts.map((a) => a.id);
      if (attemptIds.length > 0) {
        await prisma.answer.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await prisma.proctorTelemetryEvent.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await prisma.reEvaluationRequest.deleteMany({ where: { attemptId: { in: attemptIds } } });
        await prisma.examAttempt.deleteMany({ where: { examId: tempExam.id } });
      }
      await prisma.question.deleteMany({ where: { examId: tempExam.id } });
      await prisma.examBlueprint.deleteMany({ where: { examId: tempExam.id } });
      const rules = await prisma.examRule.findMany({ where: { examId: tempExam.id }, select: { id: true } });
      if (rules.length > 0) {
        await prisma.examRuleVersion.deleteMany({ where: { examRuleId: { in: rules.map((r) => r.id) } } });
        await prisma.examRule.deleteMany({ where: { examId: tempExam.id } });
      }
      await prisma.auditLog.deleteMany({ where: { entityId: tempExam.id } });
      await prisma.exam.deleteMany({ where: { id: tempExam.id } });
    }
  }

  it("verifies Asia/Kolkata (IST) timezone parsing, UTC conversion, and round-trip formatting", () => {
    const utcDate = parseIstDateTimeToUtc("2026-12-15", "10:00");
    expect(utcDate).not.toBeNull();
    // 10:00 IST (UTC+05:30) === 04:30 UTC
    expect(utcDate!.toISOString()).toBe("2026-12-15T04:30:00.000Z");

    const parts = getIstDateTimeParts(utcDate!);
    expect(parts.date).toBe("2026-12-15");
    expect(parts.time).toBe("10:00");
    expect(parts.formattedTime).toContain("IST");

    const windowFormatted = formatIstScheduleWindow(
      parseIstDateTimeToUtc("2026-12-15", "10:00")!,
      parseIstDateTimeToUtc("2026-12-15", "13:00")!
    );
    expect(windowFormatted.dateLabel).toContain("15");
    expect(windowFormatted.windowSummary).toContain("IST");

    // Reject invalid calendar dates like Feb 30
    expect(parseIstDateTimeToUtc("2026-02-30", "10:00")).toBeNull();
  });

  it("TC-01: Valid paper publication with a complete schedule persists SCHEDULED status and UTC schedule fields", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = profEleanor;

      const futureIstParts = getIstDateTimeParts(new Date(Date.now() + 48 * 3600_000));
      const req = new Request(`http://localhost:3000/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
          examDate: futureIstParts.date,
          startTime: "10:00",
          endTime: "13:00",
          durationMinutes: 90,
        }),
      });

      const res = await putExamRoute(req, { params: Promise.resolve({ id: examId }) });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.exam.status).toBe("SCHEDULED");
      expect(data.exam.durationMinutes).toBe(90);

      const expectedStartUtc = parseIstDateTimeToUtc(futureIstParts.date, "10:00")!;
      const expectedEndUtc = parseIstDateTimeToUtc(futureIstParts.date, "13:00")!;

      const persisted = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
      expect(persisted.status).toBe("SCHEDULED");
      expect(persisted.durationMinutes).toBe(90);
      expect(persisted.startWindow.toISOString()).toBe(expectedStartUtc.toISOString());
      expect(persisted.endWindow.toISOString()).toBe(expectedEndUtc.toISOString());
    });
  });

  it("TC-02: Missing schedule details rejects SCHEDULED publication with a clear validation message", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = profEleanor;

      const req = new Request(`http://localhost:3000/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
        }),
      });

      const res = await putExamRoute(req, { params: Promise.resolve({ id: examId }) });
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.error).toMatch(/provide examination date, availability start time, availability end time/i);

      const persisted = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
      expect(persisted.status).toBe("DRAFT");
    });
  });

  it("TC-03: Invalid examination timing (past date, start >= end, invalid duration) is rejected", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = profEleanor;
      const futureDate = getIstDateTimeParts(new Date(Date.now() + 48 * 3600_000)).date;

      // 1. Past date
      const pastReq = new Request(`http://localhost:3000/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
          examDate: "2020-01-01",
          startTime: "10:00",
          endTime: "12:00",
          durationMinutes: 60,
        }),
      });
      const pastRes = await putExamRoute(pastReq, { params: Promise.resolve({ id: examId }) });
      const pastData = await pastRes.json();
      expect(pastRes.status).toBe(400);
      expect(pastData.error).toMatch(/cannot be in the past/i);

      // 2. Start time after end time
      const rangeReq = new Request(`http://localhost:3000/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
          examDate: futureDate,
          startTime: "14:00",
          endTime: "11:00",
          durationMinutes: 60,
        }),
      });
      const rangeRes = await putExamRoute(rangeReq, { params: Promise.resolve({ id: examId }) });
      const rangeData = await rangeRes.json();
      expect(rangeRes.status).toBe(400);
      expect(rangeData.error).toMatch(/strictly before availability end time/i);

      // 3. Invalid duration (0 minutes or > 360 minutes)
      const durReq = new Request(`http://localhost:3000/api/exams/${examId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH_PAPER",
          status: "SCHEDULED",
          examDate: futureDate,
          startTime: "10:00",
          endTime: "13:00",
          durationMinutes: 0,
        }),
      });
      const durRes = await putExamRoute(durReq, { params: Promise.resolve({ id: examId }) });
      const durData = await durRes.json();
      expect(durRes.status).toBe(400);
      expect(durData.error).toMatch(/between 5 and 360 minutes/i);
    });
  });

  it("TC-04 & TC-05: Eligible enrolled student sees the scheduled examination, while unenrolled student cannot see or start it", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      const futureDate = getIstDateTimeParts(new Date(Date.now() + 24 * 3600_000)).date;
      await prisma.exam.update({
        where: { id: examId },
        data: {
          status: "SCHEDULED",
          startWindow: parseIstDateTimeToUtc(futureDate, "10:00")!,
          endWindow: parseIstDateTimeToUtc(futureDate, "13:00")!,
          durationMinutes: 60,
        },
      });

      // TC-04: Julian Thorne (enrolled in CS301) sees the scheduled exam
      mockCurrentUser.current = julianStudent;
      const julianListRes = await getExamsListRoute();
      const julianListData = await julianListRes.json();
      expect(julianListRes.status).toBe(200);
      expect(julianListData.exams.some((e: any) => e.id === examId)).toBe(true);

      // TC-05: Rohan Mehta (enrolled ONLY in MATH210, NOT CS301) cannot see or start the CS301 exam
      mockCurrentUser.current = rohanStudent;
      const rohanListRes = await getExamsListRoute();
      const rohanListData = await rohanListRes.json();
      expect(rohanListData.exams.some((e: any) => e.id === examId)).toBe(false);

      const rohanGetExamRes = await getExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`),
        { params: Promise.resolve({ id: examId }) }
      );
      expect(rohanGetExamRes.status).toBe(403);

      const rohanStartRes = await startAttemptRoute(
        new Request("http://localhost:3000/api/student/attempts/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examId }),
        })
      );
      expect(rohanStartRes.status).toBe(403);
    });
  });

  it("TC-06: Draft examination does not appear in the Student portal or APIs", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = julianStudent;

      const listRes = await getExamsListRoute();
      const listData = await listRes.json();
      expect(listData.exams.some((e: any) => e.id === examId)).toBe(false);

      const detailRes = await getExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`),
        { params: Promise.resolve({ id: examId }) }
      );
      expect(detailRes.status).toBe(403);

      expect(
        resolveStudentExamWindowState({
          status: "DRAFT",
          startWindow: new Date(),
          endWindow: new Date(Date.now() + 3600_000),
        })
      ).toBe("HIDDEN");
    });
  });

  it("TC-07: Examination window state transitions (UPCOMING -> AVAILABLE_NOW -> CLOSED) and server rejects attempts outside window", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = julianStudent;
      const now = Date.now();

      // 1. Future window (UPCOMING) -> Server rejects start
      const futureStart = new Date(now + 3600_000);
      const futureEnd = new Date(now + 7200_000);
      await prisma.exam.update({
        where: { id: examId },
        data: { status: "SCHEDULED", startWindow: futureStart, endWindow: futureEnd },
      });

      expect(
        resolveStudentExamWindowState({
          status: "SCHEDULED",
          startWindow: futureStart,
          endWindow: futureEnd,
        })
      ).toBe("UPCOMING");

      const earlyStartRes = await startAttemptRoute(
        new Request("http://localhost:3000/api/student/attempts/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examId }),
        })
      );
      const earlyStartData = await earlyStartRes.json();
      expect(earlyStartRes.status).toBe(400);
      expect(earlyStartData.error).toMatch(/has not opened yet/i);

      // 2. Past window (CLOSED) -> Server rejects start
      const pastStart = new Date(now - 7200_000);
      const pastEnd = new Date(now - 3600_000);
      await prisma.exam.update({
        where: { id: examId },
        data: { status: "SCHEDULED", startWindow: pastStart, endWindow: pastEnd },
      });

      expect(
        resolveStudentExamWindowState({
          status: "SCHEDULED",
          startWindow: pastStart,
          endWindow: pastEnd,
        })
      ).toBe("CLOSED");

      const lateStartRes = await startAttemptRoute(
        new Request("http://localhost:3000/api/student/attempts/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examId }),
        })
      );
      const lateStartData = await lateStartRes.json();
      expect(lateStartRes.status).toBe(400);
      expect(lateStartData.error).toMatch(/window has closed/i);

      // 3. Active window (AVAILABLE_NOW) -> Server allows start
      const openStart = new Date(now - 600_000);
      const openEnd = new Date(now + 3600_000);
      await prisma.exam.update({
        where: { id: examId },
        data: { status: "SCHEDULED", startWindow: openStart, endWindow: openEnd },
      });

      expect(
        resolveStudentExamWindowState({
          status: "SCHEDULED",
          startWindow: openStart,
          endWindow: openEnd,
        })
      ).toBe("AVAILABLE_NOW");

      const validStartRes = await startAttemptRoute(
        new Request("http://localhost:3000/api/student/attempts/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examId }),
        })
      );
      const validStartData = await validStartRes.json();
      expect(validStartRes.status).toBe(201);
      expect(validStartData.success).toBe(true);
      expect(validStartData.attemptId).toBeDefined();
    });
  });

  it("TC-08: Faculty deletes an unused draft paper and removes it cleanly", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      mockCurrentUser.current = profEleanor;

      const delRes = await deleteExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: examId }) }
      );
      const delData = await delRes.json();

      expect(delRes.status).toBe(200);
      expect(delData.deleted).toBe(true);

      const checkExam = await prisma.exam.findUnique({ where: { id: examId } });
      expect(checkExam).toBeNull();

      const checkQuestions = await prisma.question.count({ where: { examId } });
      expect(checkQuestions).toBe(0);
    });
  });

  it("TC-09: Faculty deletes a scheduled unused paper and removes it from Student availability", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      await prisma.exam.update({
        where: { id: examId },
        data: { status: "SCHEDULED" },
      });

      mockCurrentUser.current = profEleanor;
      const delRes = await deleteExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: examId }) }
      );
      const delData = await delRes.json();

      expect(delRes.status).toBe(200);
      expect(delData.deleted).toBe(true);

      // Confirm student no longer sees it
      mockCurrentUser.current = julianStudent;
      const studentListRes = await getExamsListRoute();
      const studentListData = await studentListRes.json();
      expect(studentListData.exams.some((e: any) => e.id === examId)).toBe(false);
    });
  });

  it("TC-10: Faculty attempt to permanently delete a paper with existing student attempts is blocked (HTTP 409) and preserves history, while allowing safe ARCHIVE", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      await prisma.exam.update({
        where: { id: examId },
        data: { status: "COMPLETED" },
      });

      const attempt = await prisma.examAttempt.create({
        data: {
          examId,
          studentId: julianStudent.id,
          status: "SUBMITTED",
          submittedAt: new Date(),
          expiresAt: new Date(Date.now() + 1800_000),
          totalScore: 20,
          isGraded: true,
          evaluationStatus: "EVALUATED",
          resultStatus: "READY_FOR_PUBLICATION",
        },
      });

      mockCurrentUser.current = profEleanor;

      // Attempt permanent delete -> Blocked with HTTP 409
      const delRes = await deleteExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}?mode=DELETE`, { method: "DELETE" }),
        { params: Promise.resolve({ id: examId }) }
      );
      const delData = await delRes.json();

      expect(delRes.status).toBe(409);
      expect(delData.canArchive).toBe(true);
      expect(delData.error).toMatch(/Permanent deletion is blocked/i);

      // Verify exam and student attempt still exist intact
      const stillExists = await prisma.exam.findUnique({ where: { id: examId } });
      expect(stillExists).not.toBeNull();
      const attemptStillExists = await prisma.examAttempt.findUnique({ where: { id: attempt.id } });
      expect(attemptStillExists).not.toBeNull();

      // Safe Archive mode -> Succeeds and transitions status to ARCHIVED while preserving attempt
      const archRes = await deleteExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}?mode=ARCHIVE`, { method: "DELETE" }),
        { params: Promise.resolve({ id: examId }) }
      );
      const archData = await archRes.json();
      expect(archRes.status).toBe(200);
      expect(archData.archived).toBe(true);
      expect(archData.exam.status).toBe("ARCHIVED");

      const attemptAfterArchive = await prisma.examAttempt.findUnique({ where: { id: attempt.id } });
      expect(attemptAfterArchive).not.toBeNull();
    });
  });

  it("TC-11: Unauthorized Faculty member (not assigned to course) attempting deletion receives HTTP 403", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      // Dr. Arthur Morris instructs MATH210 & CS302, NOT CS301
      mockCurrentUser.current = drMorris;

      const delRes = await deleteExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: examId }) }
      );
      const delData = await delRes.json();

      expect(delRes.status).toBe(403);
      expect(delData.error).toMatch(/Forbidden/i);

      const checkExam = await prisma.exam.findUnique({ where: { id: examId } });
      expect(checkExam).not.toBeNull();
    });
  });

  it("TC-12: Question paper security — Students cannot retrieve unpublished questions or answer keys via direct APIs before starting an attempt", async () => {
    await withDisposableDraftPaper(async ({ examId }) => {
      const futureDate = getIstDateTimeParts(new Date(Date.now() + 24 * 3600_000)).date;
      await prisma.exam.update({
        where: { id: examId },
        data: {
          status: "SCHEDULED",
          startWindow: parseIstDateTimeToUtc(futureDate, "10:00")!,
          endWindow: parseIstDateTimeToUtc(futureDate, "13:00")!,
        },
      });

      mockCurrentUser.current = julianStudent;

      // 1. Direct GET /api/exams/[id]/questions is blocked with HTTP 403 for students
      const qRouteRes = await getExamQuestionsRoute(
        new Request(`http://localhost:3000/api/exams/${examId}/questions`),
        { params: Promise.resolve({ id: examId }) }
      );
      expect(qRouteRes.status).toBe(403);

      // 2. Direct GET /api/exams/[id] returns exam metadata but strips questions array before an attempt starts
      const examDetailRes = await getExamRoute(
        new Request(`http://localhost:3000/api/exams/${examId}`),
        { params: Promise.resolve({ id: examId }) }
      );
      const examDetailData = await examDetailRes.json();
      expect(examDetailRes.status).toBe(200);
      expect(examDetailData.exam.questions).toEqual([]);
      expect(examDetailData.exam.questionCount).toBe(1);
    });
  });
});
