import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminRuleHistoryClient from "./AdminRuleHistoryClient";

export const dynamic = "force-dynamic";

export default async function AdminRuleHistoryPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const versions = await prisma.examRuleVersion.findMany({
    include: {
      examRule: {
        include: {
          exam: {
            include: {
              course: { select: { code: true, title: true } },
            },
          },
        },
      },
      changedByUser: {
        select: { fullName: true, role: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedVersions = versions.map((v) => ({
    id: v.id,
    version: v.version,
    parameterValue: v.parameterValue,
    changeReason: v.changeReason,
    createdAt: v.createdAt.toISOString(),
    ruleKey: v.examRule.ruleKey,
    ruleTitle: v.examRule.title,
    currentValue: v.examRule.parameterValue,
    examTitle: v.examRule.exam.title,
    courseCode: v.examRule.exam.course.code,
    changedByName: v.changedByUser.fullName,
    changedByRole: v.changedByUser.role,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5]">
      <Navbar user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminRuleHistoryClient versions={serializedVersions} />
      </main>
    </div>
  );
}
