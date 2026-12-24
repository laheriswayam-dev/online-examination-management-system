import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { getFacultyGradebook } from "@/lib/gradebook-service";
import { getFacultyAssignedCourses } from "@/lib/course-service";
import GradebookClient from "./GradebookClient";

export const dynamic = "force-dynamic";

export default async function FacultyGradebookPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; examId?: string; semester?: string }>;
}) {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const sp = await searchParams;

  const [records, courses, exams] = await Promise.all([
    getFacultyGradebook(user.id, user.role, {
      courseId: sp.courseId,
      examId: sp.examId,
      semester: sp.semester,
    }),
    getFacultyAssignedCourses(user.id, user.role),
    prisma.exam.findMany({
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
      select: { id: true, title: true, courseId: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <GradebookClient
          initialRecords={records}
          courses={courses.map((c) => ({ id: c.id, code: c.code, title: c.title }))}
          exams={exams}
        />
      </main>
    </div>
  );
}
