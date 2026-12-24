import prisma from "./prisma";

export function calculateLetterGrade(obtained: number, passMarks: number, maxMarks: number): string {
  if (maxMarks <= 0) return "N/A";
  if (obtained < passMarks) return "F";

  const pct = (obtained / maxMarks) * 100;
  if (pct >= 85) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 65) return "B";
  if (pct >= 50) return "C";
  return "D";
}

export interface GradebookFilterOptions {
  courseId?: string;
  examId?: string;
  semester?: string;
  search?: string;
  sortField?: string;
  sortOrder?: "asc" | "desc";
}

/**
 * Aggregates student examination marks across faculty's assigned courses.
 * Enforces course-level permission isolation.
 * Displays all enrolled students, with explicit "NOT_ATTEMPTED" status for candidates who have not yet sat.
 */
export async function getFacultyGradebook(
  userId: string,
  userRole: string,
  options?: GradebookFilterOptions
) {
  // Determine accessible courses
  let accessibleCourseIds: string[] = [];

  if (userRole === "ADMIN") {
    const allCourses = await prisma.course.findMany({ select: { id: true } });
    accessibleCourseIds = allCourses.map((c) => c.id);
  } else {
    const assignments = await prisma.facultyCourseAssignment.findMany({
      where: { facultyId: userId },
      select: { courseId: true },
    });
    accessibleCourseIds = assignments.map((a) => a.courseId);
  }

  // If specific course requested, verify access
  if (options?.courseId) {
    if (!accessibleCourseIds.includes(options.courseId)) {
      throw new Error("Forbidden: You are not authorized to view the gradebook for this course.");
    }
    accessibleCourseIds = [options.courseId];
  }

  // 1. Fetch matching attempts
  const attempts = await prisma.examAttempt.findMany({
    where: {
      exam: {
        courseId: { in: accessibleCourseIds },
        ...(options?.examId ? { id: options.examId } : {}),
        ...(options?.semester ? { course: { semester: options.semester } } : {}),
      },
      status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
      ...(options?.search
        ? {
            student: {
              OR: [
                { fullName: { contains: options.search } },
                { matriculationNumber: { contains: options.search } },
                { email: { contains: options.search } },
              ],
            },
          }
        : {}),
    },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          matriculationNumber: true,
          department: true,
        },
      },
      exam: {
        include: {
          course: true,
        },
      },
      reEvaluations: true,
    },
    orderBy: { submittedAt: "desc" },
  });

  // 2. Fetch active exams in accessible courses
  const exams = await prisma.exam.findMany({
    where: {
      courseId: { in: accessibleCourseIds },
      ...(options?.examId ? { id: options.examId } : { status: { in: ["ACTIVE", "SCHEDULED", "COMPLETED"] } }),
      ...(options?.semester ? { course: { semester: options.semester } } : {}),
    },
    include: { course: true },
  });

  // 3. Fetch all enrolled students in these courses
  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      courseId: { in: accessibleCourseIds },
      status: "ENROLLED",
      ...(options?.search
        ? {
            student: {
              OR: [
                { fullName: { contains: options.search } },
                { matriculationNumber: { contains: options.search } },
                { email: { contains: options.search } },
              ],
            },
          }
        : {}),
    },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          matriculationNumber: true,
          department: true,
        },
      },
      course: true,
    },
  });

  const records: any[] = [];
  const processedKeys = new Set<string>();

  // First, add all attempted records
  for (const att of attempts) {
    const key = `${att.student.id}-${att.exam.id}`;
    processedKeys.add(key);

    const maxMarks = att.exam.totalMarks;
    const passMarks = att.exam.passMarks;
    const totalScore = Math.max(0, Math.min(att.totalScore, maxMarks));
    const percentage = maxMarks > 0 ? parseFloat(((totalScore / maxMarks) * 100).toFixed(1)) : 0;
    const grade = att.grade || calculateLetterGrade(totalScore, passMarks, maxMarks);

    records.push({
      attemptId: att.id,
      studentId: att.student.id,
      studentName: att.student.fullName,
      matriculationNumber: att.student.matriculationNumber || "N/A",
      studentEmail: att.student.email,
      courseId: att.exam.course.id,
      courseCode: att.exam.course.code,
      courseTitle: att.exam.course.title,
      semester: att.exam.course.semester,
      examId: att.exam.id,
      examTitle: att.exam.title,
      objectiveScore: att.autoScore,
      descriptiveScore: att.manualScore,
      penaltyScore: att.penaltyScore,
      totalObtained: totalScore,
      maximumMarks: maxMarks,
      passingMarks: passMarks,
      percentage,
      grade,
      isPassed: totalScore >= passMarks,
      evaluationStatus: att.evaluationStatus || (att.isGraded ? "EVALUATED" : "PENDING_MANUAL"),
      resultPublicationStatus: att.resultStatus || (att.isPublished ? "PUBLISHED" : "DRAFT"),
      submittedAt: att.submittedAt,
      reEvaluationCount: att.reEvaluations ? att.reEvaluations.length : 0,
    });
  }

  // Second, add non-attempted rows for enrolled students
  for (const enr of enrollments) {
    const courseExams = exams.filter((e) => e.courseId === enr.courseId);
    for (const exam of courseExams) {
      const key = `${enr.student.id}-${exam.id}`;
      if (!processedKeys.has(key)) {
        processedKeys.add(key);
        records.push({
          attemptId: `not-attempted-${enr.student.id}-${exam.id}`,
          studentId: enr.student.id,
          studentName: enr.student.fullName,
          matriculationNumber: enr.student.matriculationNumber || "N/A",
          studentEmail: enr.student.email,
          courseId: enr.course.id,
          courseCode: enr.course.code,
          courseTitle: enr.course.title,
          semester: enr.course.semester,
          examId: exam.id,
          examTitle: exam.title,
          objectiveScore: 0,
          descriptiveScore: 0,
          penaltyScore: 0,
          totalObtained: null,
          maximumMarks: exam.totalMarks,
          passingMarks: exam.passMarks,
          percentage: null,
          grade: "—",
          isPassed: false,
          evaluationStatus: "NOT_ATTEMPTED",
          resultPublicationStatus: "NOT_ATTEMPTED",
          submittedAt: null,
          reEvaluationCount: 0,
        });
      }
    }
  }

  return records;
}

/**
 * Generates RFC4180 compliant CSV export for course marks and gradebooks.
 */
export function generateGradebookCSV(records: any[]): string {
  const headers = [
    "Student Name",
    "Matriculation ID",
    "Email",
    "Course Code",
    "Course Title",
    "Semester",
    "Examination",
    "Objective Score",
    "Descriptive Score",
    "Penalties",
    "Total Marks Obtained",
    "Maximum Marks",
    "Percentage",
    "Letter Grade",
    "Pass / Fail",
    "Evaluation Status",
    "Publication Status",
    "Submission Date",
  ];

  const escapeCSV = (val: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((r) => [
    escapeCSV(r.studentName),
    escapeCSV(r.matriculationNumber),
    escapeCSV(r.studentEmail),
    escapeCSV(r.courseCode),
    escapeCSV(r.courseTitle),
    escapeCSV(r.semester),
    escapeCSV(r.examTitle),
    escapeCSV(r.objectiveScore),
    escapeCSV(r.descriptiveScore),
    escapeCSV(r.penaltyScore),
    escapeCSV(r.totalObtained !== null ? r.totalObtained : "N/A"),
    escapeCSV(r.maximumMarks),
    escapeCSV(r.percentage !== null ? `${r.percentage}%` : "N/A"),
    escapeCSV(r.grade),
    escapeCSV(r.totalObtained !== null ? (r.isPassed ? "PASS" : "FAIL") : "NOT_ATTEMPTED"),
    escapeCSV(r.evaluationStatus === "NOT_ATTEMPTED" ? "Not Attempted" : r.evaluationStatus),
    escapeCSV(r.resultPublicationStatus === "NOT_ATTEMPTED" ? "Not Attempted" : r.resultPublicationStatus),
    escapeCSV(r.submittedAt ? new Date(r.submittedAt).toISOString() : "N/A"),
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
}
