import prisma from "./prisma";
import { PRESET_EXAM_RULES } from "../types";
import { logAudit } from "./audit";

/**
 * Initializes default institutional rules for a newly created examination.
 */
export async function initializeExamRules(examId: string, authorUserId: string) {
  for (const preset of PRESET_EXAM_RULES) {
    const rule = await prisma.examRule.create({
      data: {
        examId,
        ruleKey: preset.key,
        title: preset.title,
        description: preset.description,
        parameterValue: preset.defaultValue,
        version: 1,
        isActive: true,
      },
    });

    await prisma.examRuleVersion.create({
      data: {
        examRuleId: rule.id,
        version: 1,
        parameterValue: preset.defaultValue,
        changedByUserId: authorUserId,
        changeReason: "Initial examination rule baseline configured upon creation.",
      },
    });
  }
}

/**
 * Updates an examination rule, automatically incrementing its version
 * and appending an immutable entry to ExamRuleVersion.
 */
export async function updateExamRule({
  examRuleId,
  parameterValue,
  changeReason,
  changedByUserId,
}: {
  examRuleId: string;
  parameterValue: string;
  changeReason: string;
  changedByUserId: string;
}) {
  const existingRule = await prisma.examRule.findUniqueOrThrow({
    where: { id: examRuleId },
    include: { exam: true },
  });

  const nextVersion = existingRule.version + 1;

  const [updatedRule, newVersionEntry] = await prisma.$transaction([
    prisma.examRule.update({
      where: { id: examRuleId },
      data: {
        parameterValue,
        version: nextVersion,
      },
    }),
    prisma.examRuleVersion.create({
      data: {
        examRuleId,
        version: nextVersion,
        parameterValue,
        changedByUserId,
        changeReason,
      },
    }),
  ]);

  await logAudit({
    userId: changedByUserId,
    action: "RULE_MODIFIED",
    entityType: "ExamRule",
    entityId: examRuleId,
    details: {
      examId: existingRule.examId,
      ruleKey: existingRule.ruleKey,
      previousValue: existingRule.parameterValue,
      newValue: parameterValue,
      version: nextVersion,
      changeReason,
    },
  });

  return { updatedRule, newVersionEntry };
}

/**
 * Retrieves all rules for an exam including their full version history.
 */
export async function getExamRulesWithHistory(examId: string) {
  return prisma.examRule.findMany({
    where: { examId },
    include: {
      versions: {
        include: {
          changedByUser: {
            select: {
              id: true,
              fullName: true,
              role: true,
              email: true,
            },
          },
        },
        orderBy: { version: "desc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Checks an ongoing student attempt against active exam rules and returns violation flags.
 */
export async function checkAttemptRuleViolations(attemptId: string) {
  const attempt = await prisma.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      exam: {
        include: { rules: true },
      },
      telemetryEvents: true,
    },
  });

  const rulesMap = new Map<string, string>();
  attempt.exam.rules.forEach((r) => {
    if (r.isActive) rulesMap.set(r.ruleKey, r.parameterValue);
  });

  if (attempt.ruleSnapshotJson) {
    try {
      const snapshotRules = JSON.parse(attempt.ruleSnapshotJson);
      if (Array.isArray(snapshotRules) && snapshotRules.length > 0) {
        rulesMap.clear();
        snapshotRules.forEach((r: { ruleKey?: string; parameterValue?: string; isActive?: boolean }) => {
          if (r.ruleKey && r.parameterValue !== undefined && r.isActive !== false) {
            rulesMap.set(r.ruleKey, String(r.parameterValue));
          }
        });
      }
    } catch {
      // fallback to live exam rules
    }
  }

  const tabSwitchLimit = parseInt(rulesMap.get("TAB_SWITCH_LIMIT") ?? "3", 10);
  const tabSwitchCount = attempt.telemetryEvents.filter((e) => e.eventType === "TAB_SWITCH").length;
  const isTabLimitExceeded = tabSwitchCount >= tabSwitchLimit;

  return {
    attemptId,
    tabSwitchCount,
    tabSwitchLimit,
    isTabLimitExceeded,
    violations: [
      ...(isTabLimitExceeded
        ? [
            {
              rule: "TAB_SWITCH_LIMIT",
              severity: "CRITICAL",
              message: `Candidate exceeded allowed tab switches (${tabSwitchCount}/${tabSwitchLimit}).`,
            },
          ]
        : []),
    ],
  };
}
