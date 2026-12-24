import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { getCourseStudentRoster, checkFacultyCourseAccess } from "@/lib/course-service";
import CourseRosterClient from "./CourseRosterClient";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const { id } = await params;

  try {
    await checkFacultyCourseAccess(user.id, user.role, id);
  } catch {
    redirect("/faculty/courses");
  }

  try {
    const data = await getCourseStudentRoster(id);
    return (
      <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
        <Navbar user={user} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <CourseRosterClient course={data.course} initialStudents={data.students} />
        </main>
      </div>
    );
  } catch (error) {
    notFound();
  }
}
