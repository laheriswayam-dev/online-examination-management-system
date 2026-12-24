import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminStudentsClient from "./AdminStudentsClient";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    include: {
      courseEnrollments: {
        include: { course: { select: { id: true, code: true, title: true } } },
      },
      attempts: {
        select: {
          id: true,
          status: true,
          totalScore: true,
          percentage: true,
          isPublished: true,
        },
      },
    },
    orderBy: { fullName: "asc" },
  });

  const serializedStudents = students.map((s) => ({
    id: s.id,
    fullName: s.fullName,
    matriculationNumber: s.matriculationNumber || "N/A",
    email: s.email,
    department: s.department || "General Engineering",
    createdAt: s.createdAt.toISOString(),
    enrolledCourses: s.courseEnrollments.map((e) => ({
      id: e.course.id,
      code: e.course.code,
      title: e.course.title,
      status: e.status,
    })),
    totalAttempts: s.attempts.length,
    completedAttempts: s.attempts.filter(
      (a) => a.status === "SUBMITTED" || a.status === "TIMED_OUT"
    ).length,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminStudentsClient students={serializedStudents} />
      </main>
    </div>
  );
}
