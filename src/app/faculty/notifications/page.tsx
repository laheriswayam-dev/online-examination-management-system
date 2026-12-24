import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FacultyNotificationsClient from "./FacultyNotificationsClient";

export const dynamic = "force-dynamic";

export default async function FacultyNotificationsPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "FACULTY" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const serializedNotifications = notifications.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link,
    isRead: n.isRead,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <FacultyNotificationsClient initialNotifications={serializedNotifications} />
      </main>
    </div>
  );
}
