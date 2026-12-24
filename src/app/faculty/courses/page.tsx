import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { BookOpen, Users, ArrowRight } from "lucide-react";
import { getFacultyAssignedCourses } from "@/lib/course-service";

export const dynamic = "force-dynamic";

export default async function FacultyCoursesPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const courses = await getFacultyAssignedCourses(user.id, user.role);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="border-b border-[#E8E3DA] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
              <Users className="w-4 h-4" />
              <span>Academic Cohort Management</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
              Assigned Courses & Student Rosters
            </h1>
            <p className="text-sm text-[#48544E] mt-1">
              Review enrolled candidate rosters, track attendance and attempts, and audit student performance across your assigned curriculum.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-xs text-[#75837B] font-medium">
              Assigned Courses: <span className="font-mono font-bold text-[#18221D]">{courses.length}</span>
            </span>
          </div>
        </div>

        {/* Course Cards Grid */}
        {courses.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <BookOpen className="w-12 h-12 text-[#75837B] mx-auto mb-4" />
            <h2 className="font-serif text-xl font-semibold text-[#18221D]">
              No Assigned Courses Found
            </h2>
            <p className="text-sm text-[#75837B] mt-1 max-w-md mx-auto">
              You are currently not assigned to instruct any active courses. Contact the institutional academic registry for course assignments.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const scheduledExams = course.exams.filter((e) => e.status === "SCHEDULED" || e.status === "ACTIVE").length;
              const publishedResults = course.exams.filter((e) => e.isResultPublished).length;

              return (
                <div
                  key={course.id}
                  className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    {/* Header: Course Code & Semester */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                        {course.code}
                      </span>
                      <span className="text-xs text-[#75837B] font-mono">
                        {course.semester} • {course.academicYear}
                      </span>
                    </div>

                    <h2 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-1 mb-1">
                      {course.title}
                    </h2>
                    <p className="text-xs text-[#75837B] mb-4">
                      {course.department} • {course.credits} Credits
                    </p>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-lg bg-[#FBF9F5] border border-[#E8E3DA] mb-4">
                      <div>
                        <span className="text-[11px] text-[#75837B] block">Students</span>
                        <span className="font-mono text-sm font-semibold text-[#18221D]">
                          {course._count.enrollments}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#75837B] block">Scheduled</span>
                        <span className="font-mono text-sm font-semibold text-[#163828]">
                          {scheduledExams}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-[#75837B] block">Published</span>
                        <span className="font-mono text-sm font-semibold text-[#1B663E]">
                          {publishedResults}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Link */}
                  <div className="pt-4 border-t border-[#E8E3DA]">
                    <Link
                      href={`/faculty/courses/${course.id}`}
                      className="w-full py-2 px-3 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors shadow-sm"
                    >
                      <Users className="w-3.5 h-3.5 mr-1.5" />
                      View Enrolled Student Roster
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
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
