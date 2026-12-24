import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import {
  BookOpen,
  GraduationCap,
  Award,
  Calendar,
  Clock,
  User,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function StudentCoursesPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  // Fetch student enrollments
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { studentId: user.id, status: "ENROLLED" },
    include: {
      course: {
        include: {
          facultyAssignments: {
            include: { faculty: { select: { fullName: true } } },
          },
          exams: {
            where: { status: { in: ["ACTIVE", "SCHEDULED", "COMPLETED"] } },
            select: { id: true, title: true, status: true },
          },
        },
      },
    },
    orderBy: { course: { code: "asc" } },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E3DA] pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Academic Curriculum Enrollment</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Enrolled Academic Courses
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Curricular modules registered for this semester, course instructors, credit weighting, and upcoming examinations.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg text-xs font-medium text-[#18221D]">
              <span className="text-[#75837B]">Enrolled Courses: </span>
              <span className="font-bold text-[#163828] font-mono">{enrollments.length}</span>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        {enrollments.length === 0 ? (
          <div className="py-16 text-center text-[#75837B] bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <BookOpen className="w-12 h-12 text-[#75837B] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#18221D]">No courses currently enrolled</p>
            <p className="text-xs text-[#75837B] mt-1">
              Contact the Office of the Registrar if your semester registration has not yet populated.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrollments.map((enr) => {
              const c = enr.course;
              const instructors = c.facultyAssignments.map((a) => a.faculty.fullName);

              return (
                <div
                  key={enr.id}
                  className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                        {c.code}
                      </span>
                      <span className="text-[10px] font-bold text-[#163828] bg-[#EBF3EE] px-2 py-0.5 rounded uppercase">
                        {enr.status}
                      </span>
                    </div>

                    <h2 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-1">
                      {c.title}
                    </h2>
                    <p className="text-xs text-[#48544E] mt-1 line-clamp-2">
                      {c.department}
                    </p>

                    <div className="mt-4 pt-4 border-t border-[#E8E3DA] space-y-2 text-xs text-[#48544E]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B]">Academic Credits:</span>
                        <span className="font-mono font-bold text-[#18221D]">{c.credits} Credits</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B]">Semester / Session:</span>
                        <span className="font-mono text-[#18221D]">{enr.semester}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B]">Instructor:</span>
                        <span className="font-medium text-[#18221D]">
                          {instructors.length > 0 ? instructors.join(", ") : "Faculty Staff"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#75837B]">Examinations:</span>
                        <span className="font-mono font-bold text-[#163828]">{c.exams.length} scheduled</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E8E3DA] flex items-center justify-between">
                    <Link
                      href="/student/exams"
                      className="text-xs font-semibold text-[#163828] hover:underline inline-flex items-center space-x-1"
                    >
                      <span>View Course Exams</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <Link
                      href="/student/performance"
                      className="px-3 py-1 bg-[#FBF9F5] hover:bg-[#E8E3DA] text-[#163828] rounded border border-[#E8E3DA] text-xs font-medium transition-colors"
                    >
                      Transcript
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
