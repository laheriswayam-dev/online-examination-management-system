import { describe, it, expect, beforeAll } from "vitest";
import prisma from "@/lib/prisma";
import { updateExamRule, getExamRulesWithHistory } from "@/lib/rules-engine";

describe("Dynamic Examination Rule Engine & Version History", () => {
  let courseId: string;
  let authorUserId: string;

  beforeAll(async () => {
    const seededExam = await prisma.exam.findFirstOrThrow({
      select: { courseId: true, createdById: true },
    });
    courseId = seededExam.courseId;
    authorUserId = seededExam.createdById;
  });

  async function withIsolatedRuleFixture<T>(
    fn: (fixture: { examId: string; ruleId: string; userId: string }) => Promise<T>
  ): Promise<T> {
    const now = Date.now();
    const tempExam = await prisma.exam.create({
      data: {
        courseId,
        createdById: authorUserId,
        title: "Temporary Rule Engine Isolation Fixture",
        description: "Ephemeral exam fixture for deterministic rule engine tests",
        durationMinutes: 60,
        startWindow: new Date(now + 3600_000),
        endWindow: new Date(now + 7200_000),
        totalMarks: 50,
        passMarks: 20,
        status: "DRAFT",
      },
    });

    const tempRule = await prisma.examRule.create({
      data: {
        examId: tempExam.id,
        ruleKey: "TAB_SWITCH_LIMIT",
        title: "Maximum Tab Switch Allowance",
        description: "Number of blurred window / tab switch events permitted before flagging candidate session.",
        parameterValue: "3",
        version: 1,
        isActive: true,
      },
    });

    await prisma.examRuleVersion.create({
      data: {
        examRuleId: tempRule.id,
        version: 1,
        parameterValue: "3",
        changedByUserId: authorUserId,
        changeReason: "Initial examination rule baseline configured upon creation.",
      },
    });

    try {
      return await fn({
        examId: tempExam.id,
        ruleId: tempRule.id,
        userId: authorUserId,
      });
    } finally {
      await prisma.examRuleVersion.deleteMany({
        where: { examRuleId: tempRule.id },
      });
      await prisma.auditLog.deleteMany({
        where: { entityType: "ExamRule", entityId: tempRule.id },
      });
      await prisma.examRule.deleteMany({
        where: { id: tempRule.id },
      });
      await prisma.exam.deleteMany({
        where: { id: tempExam.id },
      });
    }
  }

  it("updates an existing rule and appends an immutable version history entry", async () => {
    await withIsolatedRuleFixture(async ({ ruleId, userId }) => {
      const existingRule = await prisma.examRule.findUniqueOrThrow({
        where: { id: ruleId },
      });

      expect(existingRule.version).toBe(1);
      expect(existingRule.parameterValue).toBe("3");

      const initialVersion = existingRule.version;
      const testChangeReason = "Integration test rule modification for security compliance.";

      const result = await updateExamRule({
        examRuleId: ruleId,
        parameterValue: "5",
        changeReason: testChangeReason,
        changedByUserId: userId,
      });

      expect(result.updatedRule.version).toBe(initialVersion + 1);
      expect(result.updatedRule.parameterValue).toBe("5");
      expect(result.newVersionEntry.version).toBe(initialVersion + 1);
      expect(result.newVersionEntry.parameterValue).toBe("5");
      expect(result.newVersionEntry.changeReason).toBe(testChangeReason);
      expect(result.newVersionEntry.changedByUserId).toBe(userId);
    });
  });

  it("retrieves rules with full descending chronological version history", async () => {
    await withIsolatedRuleFixture(async ({ examId, ruleId, userId }) => {
      await updateExamRule({
        examRuleId: ruleId,
        parameterValue: "5",
        changeReason: "Integration test rule modification for security compliance.",
        changedByUserId: userId,
      });

      const rules = await getExamRulesWithHistory(examId);
      expect(rules.length).toBe(1);

      const targetRule = rules.find((r) => r.id === ruleId);
      expect(targetRule).toBeDefined();
      expect(targetRule!.parameterValue).toBe("5");
      expect(targetRule!.version).toBe(2);
      expect(targetRule!.versions.length).toBe(2);

      // Verify ordering: highest version first
      const versions = targetRule!.versions.map((v) => v.version);
      expect(versions).toEqual([2, 1]);
      expect(targetRule!.versions[0].parameterValue).toBe("5");
      expect(targetRule!.versions[1].parameterValue).toBe("3");
    });
  });
});
