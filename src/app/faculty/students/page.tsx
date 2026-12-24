import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyStudentsClient from "./FacultyStudentsClient";

export const dynamic = "force-dynamic";

export default async function FacultyStudentsPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  // 1. Fetch courses assigned to this faculty member
  const assignments = await prisma.facultyCourseAssignment.findMany({
    where: user.role === "FACULTY" ? { facultyId: user.id } : {},
    include: {
      course: true,
    },
  });

  const assignedCourseIds = assignments.map((a) => a.courseId);

  // If faculty has no assigned courses yet, also check if they created any exams
  const createdExams = await prisma.exam.findMany({
    where: { createdById: user.id },
    select: { courseId: true },
  });
  const allRelevantCourseIds = Array.from(
    new Set([...assignedCourseIds, ...createdExams.map((e) => e.courseId)])
  );

  // 2. Fetch all enrollments for these courses
  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      courseId: { in: allRelevantCourseIds },
    },
    include: {
      course: true,
      student: {
        include: {
          attempts: {
            where: {
              exam: { courseId: { in: allRelevantCourseIds } },
            },
            include: {
              exam: { select: { id: true, title: true, totalMarks: true, isResultPublished: true } },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
    orderBy: { student: { fullName: "asc" } },
  });

  // 3. Transform into rich student roster records
  const studentMap = new Map<string, any>();

  for (const enr of enrollments) {
    const s = enr.student;
    const existing = studentMap.get(s.id) || {
      id: s.id,
      fullName: s.fullName,
      matriculationNumber: s.matriculationNumber || "N/A",
      email: s.email,
      department: s.department || "Engineering & Technology",
      enrolledCourses: [],
      attempts: [],
      totalAttempts: 0,
      completedAttempts: 0,
      publishedAttempts: 0,
      totalMarksObtained: 0,
      totalMaxMarks: 0,
      averagePercentage: null as number | null,
    };

    if (!existing.enrolledCourses.some((c: any) => c.id === enr.course.id)) {
      existing.enrolledCourses.push({
        id: enr.course.id,
        code: enr.course.code,
        title: enr.course.title,
        semester: enr.semester,
        academicYear: enr.academicYear,
        status: enr.status,
      });
    }

    // Process attempts
    for (const att of s.attempts) {
      if (!existing.attempts.some((a: any) => a.id === att.id)) {
        existing.attempts.push({
          id: att.id,
          examId: att.exam.id,
          examTitle: att.exam.title,
          totalScore: att.totalScore,
          maxMarks: att.exam.totalMarks,
          percentage: att.percentage,
          grade: att.grade,
          status: att.status,
          isPublished: att.exam.isResultPublished,
          submittedAt: att.submittedAt,
        });

        existing.totalAttempts++;
        if (att.status === "SUBMITTED" || att.status === "TIMED_OUT") {
          existing.completedAttempts++;
        }
        if (att.exam.isResultPublished && att.status !== "IN_PROGRESS") {
          existing.publishedAttempts++;
          existing.totalMarksObtained += att.totalScore;
          existing.totalMaxMarks += att.exam.totalMarks;
        }
      }
    }

    if (existing.totalMaxMarks > 0) {
      existing.averagePercentage = Math.round((existing.totalMarksObtained / existing.totalMaxMarks) * 100);
    }

    studentMap.set(s.id, existing);
  }

  const studentsList = Array.from(studentMap.values());
  const coursesList = assignments.map((a) => a.course);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyStudentsClient students={studentsList} courses={coursesList} />
      </main>
    </div>
  );
}
