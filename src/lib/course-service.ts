import prisma from "./prisma";

/**
 * Returns courses assigned to the logged-in faculty member.
 * Admins have institution-wide access to all courses.
 */
export async function getFacultyAssignedCourses(userId: string, userRole: string) {
  if (userRole === "ADMIN") {
    return prisma.course.findMany({
      include: {
        facultyAssignments: {
          include: {
            faculty: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
            exams: true,
          },
        },
        exams: {
          select: {
            id: true,
            title: true,
            status: true,
            isResultPublished: true,
          },
        },
      },
      orderBy: { code: "asc" },
    });
  }

  // Faculty must only see courses assigned to them
  return prisma.course.findMany({
    where: {
      facultyAssignments: {
        some: { facultyId: userId },
      },
    },
    include: {
      facultyAssignments: {
        include: {
          faculty: {
            select: { id: true, fullName: true, email: true },
          },
        },
      },
      _count: {
        select: {
          enrollments: true,
          exams: true,
        },
      },
      exams: {
        select: {
          id: true,
          title: true,
          status: true,
          isResultPublished: true,
        },
      },
    },
    orderBy: { code: "asc" },
  });
}

/**
 * Validates that a faculty member is assigned to the specified course.
 * Throws an authorization error if unauthorized.
 */
export async function checkFacultyCourseAccess(userId: string, userRole: string, courseId: string) {
  if (userRole === "ADMIN") return true;

  const assignment = await prisma.facultyCourseAssignment.findFirst({
    where: {
      courseId,
      facultyId: userId,
    },
  });

  if (!assignment) {
    throw new Error("Forbidden: You are not assigned to instruct this academic course.");
  }

  return true;
}

/**
 * Retrieves the enrolled student roster for a course with academic statistics.
 */
export async function getCourseStudentRoster(
  courseId: string,
  options?: { search?: string; status?: string }
) {
  const course = await prisma.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      exams: {
        select: { id: true, title: true, totalMarks: true, isResultPublished: true },
      },
    },
  });

  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      courseId,
      ...(options?.status ? { status: options.status } : {}),
      ...(options?.search
        ? {
          student: {
            OR: [
              { fullName: { contains: options.search } },
              { email: { contains: options.search } },
              { matriculationNumber: { contains: options.search } },
            ],
          },
        }
        : {}),
    },
    include: {
      student: {
        include: {
          attempts: {
            where: {
              exam: { courseId },
            },
            include: {
              exam: true,
            },
          },
        },
      },
    },
    orderBy: { student: { fullName: "asc" } },
  });

  const roster = enrollments.map((enr) => {
    const student = enr.student;
    const attempts = student.attempts;

    const completedAttempts = attempts.filter((a) => a.status === "SUBMITTED" || a.status === "TIMED_OUT");
    const publishedAttempts = completedAttempts.filter((a) => a.isPublished || a.resultStatus === "PUBLISHED");
    const pendingEvaluations = completedAttempts.filter((a) => !a.isGraded || a.evaluationStatus === "PENDING_MANUAL");

    // Average published score
    let avgPublishedScore = 0;
    if (publishedAttempts.length > 0) {
      const sum = publishedAttempts.reduce((acc, curr) => acc + (curr.percentage || 0), 0);
      avgPublishedScore = parseFloat((sum / publishedAttempts.length).toFixed(1));
    }

    return {
      studentId: student.id,
      name: student.fullName,
      matriculationNumber: student.matriculationNumber || "N/A",
      email: student.email,
      enrollmentStatus: enr.status,
      enrolledAt: enr.enrolledAt,
      semester: enr.semester,
      academicYear: enr.academicYear,
      examsAttemptedCount: attempts.length,
      completedExamsCount: completedAttempts.length,
      pendingEvaluationsCount: pendingEvaluations.length,
      averagePublishedScore: avgPublishedScore,
    };
  });

  return {
    course: {
      id: course.id,
      code: course.code,
      title: course.title,
      department: course.department,
      semester: course.semester,
      academicYear: course.academicYear,
      credits: course.credits,
    },
    totalStudents: roster.length,
    students: roster,
  };
}

/**
 * Retrieves granular performance details for a specific student in an assigned course.
 */
export async function getStudentCourseDetail(courseId: string, studentId: string) {
  const student = await prisma.user.findUniqueOrThrow({
    where: { id: studentId },
    select: {
      id: true,
      fullName: true,
      email: true,
      matriculationNumber: true,
      department: true,
    },
  });

  const course = await prisma.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      exams: {
        include: {
          questions: { select: { id: true, points: true, type: true, prompt: true } },
        },
      },
    },
  });

  const attempts = await prisma.examAttempt.findMany({
    where: {
      studentId,
      exam: { courseId },
    },
    include: {
      exam: true,
      answers: {
        include: {
          question: true,
        },
      },
      reEvaluations: true,
    },
    orderBy: { startedAt: "desc" },
  });

  return {
    student,
    course: {
      id: course.id,
      code: course.code,
      title: course.title,
    },
    attempts: attempts.map((a) => ({
      id: a.id,
      examId: a.examId,
      examTitle: a.exam.title,
      attemptNumber: a.attemptNumber,
      status: a.status,
      evaluationStatus: a.evaluationStatus,
      resultStatus: a.resultStatus,
      isPublished: a.isPublished,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      autoScore: a.autoScore,
      manualScore: a.manualScore,
      penaltyScore: a.penaltyScore,
      totalScore: a.totalScore,
      maxMarks: a.exam.totalMarks,
      percentage: a.percentage,
      grade: a.grade,
      feedbackComments: a.feedbackComments,
      answers: a.answers.map((ans) => ({
        questionId: ans.questionId,
        prompt: ans.question.prompt,
        type: ans.question.type,
        maxPoints: ans.question.points,
        awardedPoints: ans.awardedPoints,
        responseValue: ans.responseValue,
        isOverridden: ans.isOverridden,
        overrideReason: ans.overrideReason,
        feedbackText: ans.feedbackText,
      })),
      reEvaluations: a.reEvaluations,
    })),
  };
}

export interface StudentTranscriptExam {
  examId: string;
  examTitle: string;
  totalMarks: number;
  passMarks: number;
  attempt: {
    attemptId: string;
    submittedAt: Date | null;
    autoScore: number;
    manualScore: number;
    totalScore: number;
    percentage: number;
    grade: string | null;
    isPassed: boolean;
    resultStatus: string;
  } | null;
}

export interface StudentTranscriptCourse {
  courseId: string;
  code: string;
  title: string;
  department: string;
  semester: string;
  academicYear: string;
  credits: number;
  enrollmentStatus: string;
  exams: StudentTranscriptExam[];
}

export interface StudentTranscriptResult {
  student: {
    id: string;
    fullName: string;
    email: string;
    matriculationNumber: string | null;
    department: string | null;
  };
  summary: {
    totalCourses: number;
    totalExamsCompleted: number;
    totalPublishedCredits: number;
    overallAverage: number;
  };
  courses: StudentTranscriptCourse[];
}

/**
 * Retrieves the aggregated academic transcript and course-wise performance for a student.
 * Only officially published examination results are exposed to the student.
 */
export async function getStudentTranscript(studentId: string): Promise<StudentTranscriptResult> {
  const student = await prisma.user.findUniqueOrThrow({
    where: { id: studentId },
    select: {
      id: true,
      fullName: true,
      email: true,
      matriculationNumber: true,
      department: true,
    },
  });

  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId },
    include: {
      course: {
        include: {
          exams: {
            where: { isResultPublished: true },
            include: {
              attempts: {
                where: {
                  studentId,
                  isPublished: true,
                  status: { in: ["SUBMITTED", "TIMED_OUT", "TERMINATED"] },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
  });

  let totalPublishedCredits = 0;
  let totalWeightedScore = 0;
  let totalExamsCompleted = 0;

  const courses: StudentTranscriptCourse[] = enrollments.map((enr) => {
    const course = enr.course;
    const exams: StudentTranscriptExam[] = course.exams.map((exam) => {
      const attempt = exam.attempts[0] || null;
      if (attempt) {
        totalExamsCompleted++;
        totalWeightedScore += attempt.percentage || 0;
        totalPublishedCredits += course.credits || 3;
      }

      return {
        examId: exam.id,
        examTitle: exam.title,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        attempt: attempt
          ? {
            attemptId: attempt.id,
            submittedAt: attempt.submittedAt,
            autoScore: attempt.autoScore,
            manualScore: attempt.manualScore,
            totalScore: attempt.totalScore,
            percentage: attempt.percentage,
            grade: attempt.grade,
            isPassed: (attempt.totalScore || 0) >= exam.passMarks,
            resultStatus: attempt.resultStatus,
          }
          : null,
      };
    });

    return {
      courseId: course.id,
      code: course.code,
      title: course.title,
      department: course.department,
      semester: enr.semester,
      academicYear: enr.academicYear,
      credits: course.credits,
      enrollmentStatus: enr.status,
      exams,
    };
  });

  const overallAverage =
    totalExamsCompleted > 0 ? parseFloat((totalWeightedScore / totalExamsCompleted).toFixed(1)) : 0;

  return {
    student,
    summary: {
      totalCourses: enrollments.length,
      totalExamsCompleted,
      totalPublishedCredits,
      overallAverage,
    },
    courses,
  };
}

