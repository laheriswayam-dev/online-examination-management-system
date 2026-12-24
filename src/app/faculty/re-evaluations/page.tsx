import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyReEvaluationsClient from "./FacultyReEvaluationsClient";

export const dynamic = "force-dynamic";

export default async function FacultyReEvaluationsPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  let requests;
  if (user.role === "ADMIN") {
    requests = await prisma.reEvaluationRequest.findMany({
      include: {
        student: {
          select: { id: true, fullName: true, email: true, matriculationNumber: true },
        },
        exam: {
          include: { course: true },
        },
        attempt: {
          select: { id: true, totalScore: true, percentage: true, grade: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } else {
    const assignments = await prisma.facultyCourseAssignment.findMany({
      where: { facultyId: user.id },
      select: { courseId: true },
    });
    const assignedCourseIds = assignments.map((a) => a.courseId);

    requests = await prisma.reEvaluationRequest.findMany({
      where: { courseId: { in: assignedCourseIds } },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, matriculationNumber: true },
        },
        exam: {
          include: { course: true },
        },
        attempt: {
          select: { id: true, totalScore: true, percentage: true, grade: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <FacultyReEvaluationsClient initialRequests={requests as any} />
      </main>
    </div>
  );
}
