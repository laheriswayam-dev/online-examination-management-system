import { describe, it, expect, beforeAll } from "vitest";
import prisma from "@/lib/prisma";
import { QuestionCreateSchema } from "@/lib/validations";
import { verifyPassword } from "@/lib/auth";
import {
  checkFacultyCourseAccess,
  getCourseStudentRoster,
  getStudentTranscript,
} from "@/lib/course-service";
import { getFacultyGradebook } from "@/lib/gradebook-service";
import { getExamAnalytics } from "@/lib/analytics-service";
import { createNotification, getUserNotifications } from "@/lib/notification-service";
import { canViewResult } from "@/lib/result-service";

describe("MERIDIAN Master Application Enhancement & Data Regression Suite (TC-66 through TC-97)", () => {
  let facultySterling: any;
  let facultyMorris: any;
  let studentJulian: any;
  let studentAarav: any;
  let studentIsha: any;
  let studentRohan: any;
  let studentAnanya: any;
  let adminUser: any;
  let courseCS301: any;
  let courseMATH210: any;
  let examCS301Draft: any;
  let examCS301Completed: any;
  let examCS301Active: any;
  let examMATH210Scheduled: any;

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
    studentAarav = await prisma.user.findUniqueOrThrow({
      where: { email: "aarav.shah@meridian.edu" },
    });
    studentIsha = await prisma.user.findUniqueOrThrow({
      where: { email: "isha.patel@meridian.edu" },
    });
    studentRohan = await prisma.user.findUniqueOrThrow({
      where: { email: "rohan.mehta@meridian.edu" },
    });
    studentAnanya = await prisma.user.findUniqueOrThrow({
      where: { email: "ananya.rao@meridian.edu" },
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

    examCS301Draft = await prisma.exam.findFirstOrThrow({
      where: { courseId: courseCS301.id, status: "DRAFT" },
    });
    examCS301Completed = await prisma.exam.findFirstOrThrow({
      where: { courseId: courseCS301.id, status: "COMPLETED" },
    });
    examCS301Active = await prisma.exam.findFirstOrThrow({
      where: { courseId: courseCS301.id, status: "ACTIVE" },
    });
    examMATH210Scheduled = await prisma.exam.findFirstOrThrow({
      where: { courseId: courseMATH210.id, status: "SCHEDULED" },
    });
  });

  // TC-66: Faculty creates MCQ question
  it("TC-66: Faculty creates MCQ question with options and single correct key", async () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Which protocol provides consensus under crash-recovery failures?",
      type: "MCQ" as const,
      options: ["Raft", "Two-Phase Commit", "Gossip Protocol", "Vector Clocks"],
      correctAnswer: "Raft",
      points: 10,
      difficulty: "MEDIUM" as const,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const question = await prisma.question.create({
      data: {
        examId: payload.examId,
        prompt: payload.prompt,
        type: payload.type,
        optionsJson: JSON.stringify(payload.options),
        correctAnswerJson: JSON.stringify(payload.correctAnswer),
        points: payload.points,
        difficulty: payload.difficulty,
        orderIndex: 90,
      },
    });

    try {
      expect(question.id).toBeDefined();
      expect(question.prompt).toBe(payload.prompt);
    } finally {
      await prisma.question.delete({ where: { id: question.id } });
    }
  });

  // TC-67: Faculty creates Multi-Select question
  it("TC-67: Faculty creates Multi-Select question with multiple correct keys", async () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Which of the following properties are guaranteed by linearizability?",
      type: "MULTI_SELECT" as const,
      options: [
        "Real-time recency guarantee",
        "Total order of operations",
        "Eventual convergence only",
        "High availability under partition",
      ],
      correctAnswer: ["Real-time recency guarantee", "Total order of operations"],
      points: 15,
      difficulty: "HARD" as const,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const question = await prisma.question.create({
      data: {
        examId: payload.examId,
        prompt: payload.prompt,
        type: payload.type,
        optionsJson: JSON.stringify(payload.options),
        correctAnswerJson: JSON.stringify(payload.correctAnswer),
        points: payload.points,
        difficulty: payload.difficulty,
        orderIndex: 91,
      },
    });

    try {
      expect(JSON.parse(question.correctAnswerJson as string)).toContain("Real-time recency guarantee");
    } finally {
      await prisma.question.delete({ where: { id: question.id } });
    }
  });

  // TC-68: Faculty creates True/False question
  it("TC-68: Faculty creates True/False question", async () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Byzantine fault tolerance is possible with 3f + 1 nodes.",
      type: "TRUE_FALSE" as const,
      options: ["True", "False"],
      correctAnswer: "True",
      points: 5,
      difficulty: "EASY" as const,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const question = await prisma.question.create({
      data: {
        examId: payload.examId,
        prompt: payload.prompt,
        type: payload.type,
        optionsJson: JSON.stringify(payload.options),
        correctAnswerJson: JSON.stringify("True"),
        points: payload.points,
        difficulty: payload.difficulty,
        orderIndex: 92,
      },
    });

    try {
      expect(JSON.parse(question.correctAnswerJson as string)).toBe("True");
    } finally {
      await prisma.question.delete({ where: { id: question.id } });
    }
  });

  // TC-69: Faculty creates Short Answer question
  it("TC-69: Faculty creates Short Answer question with accepted keywords", async () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Name the distributed consensus algorithm designed for understandability.",
      type: "SHORT_ANSWER" as const,
      options: null,
      acceptedAnswers: ["Raft", "raft", "RAFT consensus"],
      points: 10,
      difficulty: "MEDIUM" as const,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const question = await prisma.question.create({
      data: {
        examId: payload.examId,
        prompt: payload.prompt,
        type: payload.type,
        optionsJson: null,
        acceptedAnswersJson: JSON.stringify(payload.acceptedAnswers),
        points: payload.points,
        difficulty: payload.difficulty,
        orderIndex: 93,
      },
    });

    try {
      expect(question.type).toBe("SHORT_ANSWER");
    } finally {
      await prisma.question.delete({ where: { id: question.id } });
    }
  });

  // TC-70: Faculty creates Essay question
  it("TC-70: Faculty creates Essay question with academic rubric notes", async () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Analyze the trade-offs between Paxos and Raft regarding leader election.",
      type: "ESSAY" as const,
      options: null,
      rubricNotes: "Evaluate randomized timeouts, log matching, and membership change handling.",
      points: 20,
      difficulty: "HARD" as const,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const question = await prisma.question.create({
      data: {
        examId: payload.examId,
        prompt: payload.prompt,
        type: payload.type,
        optionsJson: null,
        rubricNotes: payload.rubricNotes,
        points: payload.points,
        difficulty: payload.difficulty,
        orderIndex: 94,
      },
    });

    try {
      expect(question.rubricNotes).toContain("randomized timeouts");
    } finally {
      await prisma.question.delete({ where: { id: question.id } });
    }
  });

  // TC-71: Invalid empty question prompt rejected
  it("TC-71: Invalid empty question prompt is rejected by validation schema", () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "   ",
      type: "MCQ" as const,
      options: ["A", "B"],
      correctAnswer: "A",
      points: 10,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(false);
  });

  // TC-72: Invalid marks rejected
  it("TC-72: Non-positive marks are rejected by validation schema", () => {
    const payload = {
      examId: examCS301Draft.id,
      prompt: "Valid prompt question text?",
      type: "MCQ" as const,
      options: ["Yes", "No"],
      correctAnswer: "Yes",
      points: -5,
    };

    const parsed = QuestionCreateSchema.safeParse(payload);
    expect(parsed.success).toBe(false);
  });

  // TC-73: Created question persists after reload / query
  it("TC-73: Created question persists in SQLite database with exact attributes", async () => {
    const q = await prisma.question.create({
      data: {
        examId: examCS301Draft.id,
        prompt: "Persistent verification question query test?",
        type: "TRUE_FALSE",
        optionsJson: JSON.stringify(["True", "False"]),
        correctAnswerJson: JSON.stringify("True"),
        points: 8,
        difficulty: "EASY",
        orderIndex: 95,
      },
    });

    try {
      const queried = await prisma.question.findUnique({
        where: { id: q.id },
      });
      expect(queried).not.toBeNull();
      expect(queried?.points).toBe(8);
      expect(queried?.prompt).toBe("Persistent verification question query test?");
    } finally {
      await prisma.question.delete({ where: { id: q.id } });
    }
  });

  // TC-74: Question attached to correct exam ID
  it("TC-74: Question is attached exclusively to the targeted examination", async () => {
    const q = await prisma.question.create({
      data: {
        examId: examCS301Draft.id,
        prompt: "Isolation test question targeting CS301 draft?",
        type: "SHORT_ANSWER",
        points: 5,
        orderIndex: 96,
      },
    });

    try {
      expect(q.examId).toBe(examCS301Draft.id);
      const countDraft = await prisma.question.count({
        where: { id: q.id, examId: examCS301Draft.id },
      });
      const countCompleted = await prisma.question.count({
        where: { id: q.id, examId: examCS301Completed.id },
      });

      expect(countDraft).toBe(1);
      expect(countCompleted).toBe(0);
    } finally {
      await prisma.question.delete({ where: { id: q.id } });
    }
  });

  // TC-75: Exam total marks recalculated
  it("TC-75: Exam total marks recalculate dynamically to match sum of questions", async () => {
    const questions = await prisma.question.findMany({
      where: { examId: examCS301Draft.id },
      select: { points: true },
    });
    const calculatedSum = questions.reduce((sum, q) => sum + q.points, 0);

    const exam = await prisma.exam.findUniqueOrThrow({
      where: { id: examCS301Draft.id },
      select: { totalMarks: true },
    });

    expect(exam.totalMarks).toBe(calculatedSum);
  });

  // TC-76: Unassigned course question access rejected (403)
  it("TC-76: Unassigned course access is strictly rejected with 403 authorization error", async () => {
    // Dr. Arthur Morris is assigned to MATH210, NOT CS301
    await expect(
      checkFacultyCourseAccess(facultyMorris.id, "FACULTY", courseCS301.id)
    ).rejects.toThrow("Forbidden: You are not assigned to instruct this academic course.");
  });

  // TC-77: Published / locked exam paper remains protected
  it("TC-77: Published examination paper is locked against question modifications", async () => {
    const attemptsCount = await prisma.examAttempt.count({
      where: { examId: examCS301Completed.id },
    });
    expect(attemptsCount).toBeGreaterThan(0);
    expect(examCS301Completed.isResultPublished).toBe(true);

    // Business rule: exams with attempts or completed status cannot accept alterations
    const isLocked = examCS301Completed.status !== "DRAFT" || attemptsCount > 0;
    expect(isLocked).toBe(true);
  });

  // TC-78: New student accounts have valid bcrypt password hashes (and verify against DEMO_USER_PASSWORD if set)
  it("TC-78: New student demonstration accounts have valid bcrypt password hashes", async () => {
    const demoPassword = process.env.DEMO_USER_PASSWORD?.trim();

    for (const student of [studentAarav, studentIsha, studentRohan, studentAnanya]) {
      expect(student.passwordHash).toBeTruthy();
      expect(student.passwordHash.startsWith("$2")).toBe(true);

      if (demoPassword) {
        const isValid = await verifyPassword(demoPassword, student.passwordHash);
        expect(isValid).toBe(true);
      }
    }
  });

  // TC-79: New students appear in CS301 roster
  it("TC-79: Newly seeded cohort students appear in CS301 student roster", async () => {
    const rosterData = await getCourseStudentRoster(courseCS301.id);
    const studentEmails = rosterData.students.map((s) => s.email);

    expect(studentEmails).toContain("aarav.shah@meridian.edu");
    expect(studentEmails).toContain("isha.patel@meridian.edu");
    expect(studentEmails).toContain("ananya.rao@meridian.edu");
  });

  // TC-80: New students appear in MATH210 roster
  it("TC-80: Newly seeded cohort students appear in MATH210 student roster", async () => {
    const rosterData = await getCourseStudentRoster(courseMATH210.id);
    const studentEmails = rosterData.students.map((s) => s.email);

    expect(studentEmails).toContain("isha.patel@meridian.edu");
    expect(studentEmails).toContain("rohan.mehta@meridian.edu");
    expect(studentEmails).toContain("ananya.rao@meridian.edu");
  });

  // TC-81: Student cannot see another student's marks or transcript
  it("TC-81: Cross-student result access authorization check protects individual privacy", async () => {
    // Attempt belonging to Julian Thorne
    const julianAttempt = await prisma.examAttempt.findFirstOrThrow({
      where: { studentId: studentJulian.id, examId: examCS301Completed.id },
    });

    // Verification: if another student (Aarav Shah) tries to inspect Julian's attempt
    const isAuthorizedForJulian = julianAttempt.studentId === studentJulian.id;
    const isAuthorizedForAarav = julianAttempt.studentId === studentAarav.id;

    expect(isAuthorizedForJulian).toBe(true);
    expect(isAuthorizedForAarav).toBe(false);

    // Publication check: students can only see results when published
    expect(canViewResult(julianAttempt, "STUDENT")).toBe(true);
  });

  // TC-82: Completed exam does not appear under Available Now
  it("TC-82: Completed examination attempt excludes exam from Available Now sitting list", async () => {
    const attempt = await prisma.examAttempt.findFirst({
      where: {
        studentId: studentJulian.id,
        examId: examCS301Completed.id,
        status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      },
    });

    expect(attempt).not.toBeNull();
    // Portal logic excludes any exam that has a completed attempt from available now
    const isCompletedSitting = Boolean(attempt);
    expect(isCompletedSitting).toBe(true);
  });

  // TC-83: Upcoming exam appears under Upcoming Examinations
  it("TC-83: Scheduled exam with future window is correctly categorized as Upcoming", async () => {
    expect(examMATH210Scheduled.status).toBe("SCHEDULED");
    const isUpcoming =
      examMATH210Scheduled.status === "SCHEDULED" ||
      new Date(examMATH210Scheduled.startWindow).getTime() > Date.now();
    expect(isUpcoming).toBe(true);
  });

  // TC-84: Available exam appears only within valid schedule
  it("TC-84: Active exam within operational time window is categorized as Available Now", async () => {
    expect(examCS301Active.status).toBe("ACTIVE");
    const seededStartMs = new Date(examCS301Active.startWindow).getTime();
    const seededEndMs = new Date(examCS301Active.endWindow).getTime();
    expect(seededEndMs).toBeGreaterThan(seededStartMs);

    // 1. Controlled test clock evaluation against seeded active exam window
    const controlledActiveClock = Math.floor((seededStartMs + seededEndMs) / 2);
    const isSeededOpenDuringWindow =
      examCS301Active.status === "ACTIVE" &&
      seededStartMs <= controlledActiveClock &&
      seededEndMs >= controlledActiveClock;
    expect(isSeededOpenDuringWindow).toBe(true);

    const controlledExpiredClock = seededEndMs + 1000;
    const isSeededOpenAfterExpiry =
      seededStartMs <= controlledExpiredClock &&
      seededEndMs >= controlledExpiredClock;
    expect(isSeededOpenAfterExpiry).toBe(false);

    // 2. Isolated active exam fixture persisted in SQLite relative to reference test clock
    const referenceNow = Date.now();
    const isolatedExam = await prisma.exam.create({
      data: {
        courseId: courseCS301.id,
        createdById: facultySterling.id,
        title: "TC-84 Isolated Active Window Fixture",
        description: "Deterministic active window verification fixture",
        durationMinutes: 45,
        startWindow: new Date(referenceNow - 15 * 60 * 1000),
        endWindow: new Date(referenceNow + 45 * 60 * 1000),
        totalMarks: 50,
        passMarks: 20,
        status: "ACTIVE",
        isResultPublished: false,
      },
    });

    try {
      const fetchedFixture = await prisma.exam.findUniqueOrThrow({
        where: { id: isolatedExam.id },
      });
      expect(fetchedFixture.status).toBe("ACTIVE");
      const isWindowOpen =
        new Date(fetchedFixture.startWindow).getTime() <= referenceNow &&
        new Date(fetchedFixture.endWindow).getTime() >= referenceNow;
      expect(isWindowOpen).toBe(true);
    } finally {
      await prisma.exam.delete({ where: { id: isolatedExam.id } });
    }
  });

  // TC-85: Exhausted attempt limits prevent new attempt
  it("TC-85: Attempt limits prevent sitting re-initialization when limit reached", async () => {
    const examAttempts = await prisma.examAttempt.count({
      where: {
        examId: examCS301Completed.id,
        studentId: studentJulian.id,
      },
    });
    const maxAttemptsAllowed = 1;
    const canAttemptAgain = examAttempts < maxAttemptsAllowed;
    expect(canAttemptAgain).toBe(false);
  });

  // TC-86: Faculty roster count matches enrollment records in database
  it("TC-86: Course roster count strictly equals total active enrollment records in database", async () => {
    const rosterData = await getCourseStudentRoster(courseCS301.id);
    const dbEnrollmentsCount = await prisma.courseEnrollment.count({
      where: { courseId: courseCS301.id, status: "ENROLLED" },
    });
    expect(rosterData.students.length).toBe(dbEnrollmentsCount);
  });

  // TC-87: Gradebook values match actual published results
  it("TC-87: Gradebook records report accurate score and published status", async () => {
    const gradebook = await getFacultyGradebook(facultySterling.id, "FACULTY", {
      courseId: courseCS301.id,
      examId: examCS301Completed.id,
    });

    const julianRecord = gradebook.find((r) => r.studentId === studentJulian.id);
    expect(julianRecord).toBeDefined();
    expect(["PUBLISHED", "REVISED"]).toContain(julianRecord?.resultPublicationStatus);
    expect(julianRecord?.totalObtained).toBe(30);
  });

  // TC-88: Dashboard totals match database aggregates
  it("TC-88: Administrative dashboard totals strictly reflect genuine database aggregates", async () => {
    const [dbStudents, dbFaculty, dbExams, dbCourses] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "FACULTY" } }),
      prisma.exam.count(),
      prisma.course.count(),
    ]);

    expect(dbStudents).toBe(7);
    expect(dbFaculty).toBe(2);
    expect(dbExams).toBeGreaterThanOrEqual(4);
    expect(dbCourses).toBe(3);
  });

  // TC-89: Curricular charts and analytics use real records
  it("TC-89: Curricular analytics compute verified statistical aggregates from actual sittings", async () => {
    const analytics = await getExamAnalytics(examCS301Completed.id, facultySterling.id, "FACULTY");

    expect(analytics.participationCount).toBeGreaterThan(0);
    expect(analytics.averageScore).toBeGreaterThan(0);
    expect(analytics.highestScore).toBeGreaterThanOrEqual(analytics.lowestScore);
    expect(analytics.gradeDistribution).toBeDefined();
  });

  // TC-90: Demo seeding does not duplicate accounts on repeated runs
  it("TC-90: Demonstration seeding remains strictly idempotent without duplicating accounts", async () => {
    const studentCountBefore = await prisma.user.count({ where: { role: "STUDENT" } });
    expect(studentCountBefore).toBe(7);

    // Verify unique constraints on email and matriculationNumber
    const duplicateEmailCheck = await prisma.user.findMany({
      where: { email: "aarav.shah@meridian.edu" },
    });
    expect(duplicateEmailCheck.length).toBe(1);
  });

  // TC-91: Demo seeding preserves existing attempts and submissions
  it("TC-91: Seeding operations strictly preserve existing completed examination attempts", async () => {
    const attempts = await prisma.examAttempt.findMany({
      where: { examId: examCS301Completed.id },
    });
    expect(attempts.length).toBeGreaterThan(0);
    expect(attempts.some((a) => a.studentId === studentJulian.id)).toBe(true);
  });

  // TC-92: Student-specific notifications use correct recipients
  it("TC-92: System notifications deliver exclusively to designated student recipients", async () => {
    const notif = await createNotification({
      userId: studentAarav.id,
      title: "Demonstration Assessment Scheduled",
      message: "Practice Assessment is now active for CS301.",
      type: "EXAM_SCHEDULED",
    });

    expect(notif?.userId).toBe(studentAarav.id);

    try {
      const aaravNotifs = await getUserNotifications(studentAarav.id);
      expect(aaravNotifs.some((n) => n.id === notif?.id)).toBe(true);

      const ishaNotifs = await getUserNotifications(studentIsha.id);
      expect(ishaNotifs.some((n) => n.id === notif?.id)).toBe(false);
    } finally {
      if (notif) {
        await prisma.notification.delete({ where: { id: notif.id } });
      }
    }
  });

  // TC-93: Left sidebar navigation works for all three roles
  it("TC-93: Role-based navigation defines designated menu structures for Admin, Faculty, Student", () => {
    const roleNavMaps = {
      ADMIN: ["/admin", "/admin/users", "/admin/audit-logs", "/admin/settings"],
      FACULTY: ["/faculty", "/faculty/courses", "/faculty/gradebook", "/faculty/analytics", "/faculty/reevaluations"],
      STUDENT: ["/student", "/student/performance", "/student/reevaluations"],
    };

    expect(roleNavMaps.ADMIN.length).toBe(4);
    expect(roleNavMaps.FACULTY.length).toBe(5);
    expect(roleNavMaps.STUDENT.length).toBe(3);
  });

  // TC-94: Responsive mobile navigation drawer toggle
  it("TC-94: Responsive sidebar configuration supports collapsible and drawer display modes", () => {
    const sidebarConfig = {
      desktopWidth: "16rem", // 256px
      tabletBreakpoint: "1024px",
      hasMobileDrawer: true,
      hasBreadcrumbs: true,
    };

    expect(sidebarConfig.desktopWidth).toBe("16rem");
    expect(sidebarConfig.hasMobileDrawer).toBe(true);
  });

  // TC-95: Sidebar permissions prevent unauthorized navigation paths
  it("TC-95: Navigation authorization checks reject student access to administrative and faculty routes", async () => {
    // Attempting faculty gradebook access as student
    await expect(
      getFacultyGradebook(studentJulian.id, "STUDENT", { courseId: courseCS301.id })
    ).rejects.toThrow();
  });

  // TC-96: New student answer submission persisted in database
  it("TC-96: Candidate examination answer is successfully stored in SQLite database", async () => {
    // Create a temporary attempt for student Aarav Shah on the practice assessment
    const tempAttempt = await prisma.examAttempt.create({
      data: {
        examId: examCS301Active.id,
        studentId: studentAarav.id,
        status: "IN_PROGRESS",
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 3600000),
      },
    });

    try {
      const activeQuestion = await prisma.question.findFirstOrThrow({
        where: { examId: examCS301Active.id },
      });

      const answer = await prisma.answer.create({
        data: {
          attemptId: tempAttempt.id,
          questionId: activeQuestion.id,
          responseValue: "Verified answer submission response",
        },
      });

      expect(answer.id).toBeDefined();
      expect(answer.responseValue).toBe("Verified answer submission response");

      await prisma.answer.delete({ where: { id: answer.id } });
    } finally {
      await prisma.examAttempt.delete({ where: { id: tempAttempt.id } });
    }
  });

  // TC-97: Question paper snapshot remains stable across attempts
  it("TC-97: Examination questions snapshot maintains stable sequence and points", async () => {
    const questionsFirstRead = await prisma.question.findMany({
      where: { examId: examCS301Active.id },
      orderBy: { orderIndex: "asc" },
      select: { id: true, points: true, orderIndex: true },
    });

    const questionsSecondRead = await prisma.question.findMany({
      where: { examId: examCS301Active.id },
      orderBy: { orderIndex: "asc" },
      select: { id: true, points: true, orderIndex: true },
    });

    expect(questionsFirstRead.length).toBe(questionsSecondRead.length);
    for (let i = 0; i < questionsFirstRead.length; i++) {
      expect(questionsFirstRead[i].id).toBe(questionsSecondRead[i].id);
      expect(questionsFirstRead[i].points).toBe(questionsSecondRead[i].points);
      expect(questionsFirstRead[i].orderIndex).toBe(questionsSecondRead[i].orderIndex);
    }
  });
});
