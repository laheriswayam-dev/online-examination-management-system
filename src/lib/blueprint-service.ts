import prisma from "./prisma";

export interface BlueprintUnitTarget {
  unit: string;
  marks: number;
  minQuestions?: number;
}

export async function getExamBlueprint(examId: string) {
  return prisma.examBlueprint.findUnique({
    where: { examId },
  });
}

export async function upsertExamBlueprint({
  examId,
  unitDistribution,
  difficultyDistribution,
  questionTypeDistribution,
  totalMarks,
}: {
  examId: string;
  unitDistribution: BlueprintUnitTarget[];
  difficultyDistribution?: Record<string, number>;
  questionTypeDistribution?: Record<string, number>;
  totalMarks: number;
}) {
  return prisma.examBlueprint.upsert({
    where: { examId },
    create: {
      examId,
      totalMarks,
      unitDistributionJson: JSON.stringify(unitDistribution),
      difficultyDistributionJson: difficultyDistribution ? JSON.stringify(difficultyDistribution) : null,
      questionTypeDistributionJson: questionTypeDistribution ? JSON.stringify(questionTypeDistribution) : null,
    },
    update: {
      totalMarks,
      unitDistributionJson: JSON.stringify(unitDistribution),
      difficultyDistributionJson: difficultyDistribution ? JSON.stringify(difficultyDistribution) : null,
      questionTypeDistributionJson: questionTypeDistribution ? JSON.stringify(questionTypeDistribution) : null,
    },
  });
}

export async function validateExamAgainstBlueprint(examId: string) {
  const blueprint = await prisma.examBlueprint.findUnique({
    where: { examId },
  });

  const exam = await prisma.exam.findUniqueOrThrow({
    where: { id: examId },
    include: { questions: true },
  });

  if (!blueprint) {
    return {
      hasBlueprint: false,
      isCompliant: true,
      warnings: ["No institutional blueprint configured for this examination."],
      unitCoverage: [],
      currentTotalMarks: exam.questions.reduce((acc, q) => acc + q.points, 0),
    };
  }

  const targets: BlueprintUnitTarget[] = JSON.parse(blueprint.unitDistributionJson || "[]");
  const warnings: string[] = [];

  const unitActuals: Record<string, { marks: number; count: number }> = {};
  targets.forEach((t) => {
    unitActuals[t.unit] = { marks: 0, count: 0 };
  });

  let currentTotalMarks = 0;
  exam.questions.forEach((q) => {
    currentTotalMarks += q.points;
    const unit = q.unit || "Unassigned Unit";
    if (!unitActuals[unit]) {
      unitActuals[unit] = { marks: 0, count: 0 };
    }
    unitActuals[unit].marks += q.points;
    unitActuals[unit].count += 1;
  });

  // Verify total marks
  if (currentTotalMarks !== blueprint.totalMarks) {
    warnings.push(
      `Total question marks (${currentTotalMarks} pts) do not equal Blueprint target (${blueprint.totalMarks} pts).`
    );
  }

  // Verify unit coverage
  const unitCoverage = targets.map((target) => {
    const actual = unitActuals[target.unit] || { marks: 0, count: 0 };
    const marksDeficit = target.marks - actual.marks;
    const countDeficit = (target.minQuestions || 1) - actual.count;

    if (marksDeficit > 0) {
      warnings.push(
        `Unit "${target.unit}" is deficient by ${marksDeficit} marks (Configured: ${actual.marks}/${target.marks} pts).`
      );
    }
    if (countDeficit > 0) {
      warnings.push(
        `Unit "${target.unit}" requires at least ${target.minQuestions} question(s) (Found: ${actual.count}).`
      );
    }

    return {
      unit: target.unit,
      targetMarks: target.marks,
      actualMarks: actual.marks,
      targetMinQuestions: target.minQuestions || 1,
      actualCount: actual.count,
      isFulfilled: marksDeficit <= 0 && countDeficit <= 0,
    };
  });

  const isCompliant = warnings.length === 0;

  return {
    hasBlueprint: true,
    isCompliant,
    warnings,
    blueprintTotalMarks: blueprint.totalMarks,
    currentTotalMarks,
    unitCoverage,
  };
}
