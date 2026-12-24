import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminFacultyClient from "./AdminFacultyClient";

export const dynamic = "force-dynamic";

export default async function AdminFacultyPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const faculty = await prisma.user.findMany({
    where: { role: "FACULTY" },
    include: {
      facultyAssignments: {
        include: { course: { select: { id: true, code: true, title: true } } },
      },
      examsCreated: {
        select: { id: true, title: true, status: true },
      },
    },
    orderBy: { fullName: "asc" },
  });

  const serializedFaculty = faculty.map((f) => ({
    id: f.id,
    fullName: f.fullName,
    email: f.email,
    department: f.department || "Engineering & Physical Sciences",
    createdAt: f.createdAt.toISOString(),
    assignedCourses: f.facultyAssignments.map((a) => ({
      id: a.course.id,
      code: a.course.code,
      title: a.course.title,
      role: a.role,
    })),
    examsCount: f.examsCreated.length,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminFacultyClient faculty={serializedFaculty} />
      </main>
    </div>
  );
}
