import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminCoursesClient from "./AdminCoursesClient";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const courses = await prisma.course.findMany({
    include: {
      enrollments: { select: { id: true } },
      facultyAssignments: {
        include: { faculty: { select: { id: true, fullName: true } } },
      },
      exams: { select: { id: true } },
    },
    orderBy: { code: "asc" },
  });

  const serializedCourses = courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    department: c.department,
    semester: c.semester,
    academicYear: c.academicYear,
    credits: c.credits,
    description: c.description,
    enrolledCount: c.enrollments.length,
    examCount: c.exams.length,
    assignedFaculty: c.facultyAssignments.map((a) => a.faculty.fullName),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminCoursesClient courses={serializedCourses} />
      </main>
    </div>
  );
}
