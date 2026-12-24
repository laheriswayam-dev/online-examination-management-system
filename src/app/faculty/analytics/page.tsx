import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { BarChart3, ArrowRight, BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FacultyAnalyticsIndexPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const exams = await prisma.exam.findMany({
    where:
      user.role === "ADMIN"
        ? {}
        : {
            course: {
              facultyAssignments: {
                some: { facultyId: user.id },
              },
            },
          },
    include: {
      course: true,
      _count: {
        select: { attempts: true, questions: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="border-b border-[#E8E3DA] pb-6">
          <div className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#163828] mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>Curricular Measurement & Analytics</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#18221D]">
            Examination Performance Analytics
          </h1>
          <p className="text-sm text-[#48544E] mt-1">
            Select an assessment to review cohort statistical distributions, question difficulty metrics, and pass-fail demographics.
          </p>
        </div>

        {exams.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-8">
            <BookOpen className="w-12 h-12 text-[#75837B] mx-auto mb-4" />
            <h2 className="font-serif text-xl font-semibold text-[#18221D]">
              No Examinations Configured
            </h2>
            <p className="text-sm text-[#75837B] mt-1 max-w-md mx-auto">
              Analytics become active once examinations receive candidate submissions.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-[#163828] bg-[#EBF3EE] px-2.5 py-0.5 rounded border border-[#163828]/20">
                      {exam.course.code}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        exam.isResultPublished
                          ? "bg-[#1B663E]/10 text-[#1B663E]"
                          : "bg-[#75837B]/10 text-[#75837B]"
                      }`}
                    >
                      {exam.isResultPublished ? "Published" : "Draft"}
                    </span>
                  </div>

                  <h2 className="font-serif text-lg font-semibold text-[#18221D] line-clamp-2 mb-1">
                    {exam.title}
                  </h2>
                  <p className="text-xs text-[#75837B] mb-4">{exam.course.title}</p>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#48544E] bg-[#FBF9F5] p-3 rounded-lg border border-[#E8E3DA] mb-4">
                    <div>
                      <span className="text-[#75837B] block text-[11px]">Submissions</span>
                      <span className="font-mono font-medium">{exam._count.attempts} candidates</span>
                    </div>
                    <div>
                      <span className="text-[#75837B] block text-[11px]">Questions</span>
                      <span className="font-mono font-medium">{exam._count.questions} questions</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E8E3DA]">
                  <Link
                    href={`/faculty/analytics/${exam.id}`}
                    className="w-full py-2 px-3 rounded-md bg-[#163828] hover:bg-[#1E4D38] text-white text-xs font-medium flex items-center justify-center transition-colors shadow-sm"
                  >
                    <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
                    Inspect Cohort Analytics
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
