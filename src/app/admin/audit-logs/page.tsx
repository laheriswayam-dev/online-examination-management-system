import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminAuditLogsClient from "./AdminAuditLogsClient";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const logs = await prisma.auditLog.findMany({
    include: {
      user: { select: { fullName: true, role: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const serializedLogs = logs.map((l) => ({
    id: l.id,
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId,
    detailsJson: l.detailsJson,
    ipAddress: l.ipAddress || "127.0.0.1",
    createdAt: l.createdAt.toISOString(),
    userName: l.user ? l.user.fullName : "System Daemon",
    userRole: l.user ? l.user.role : "SYSTEM",
    userEmail: l.user ? l.user.email : null,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminAuditLogsClient logs={serializedLogs} />
      </main>
    </div>
  );
}
