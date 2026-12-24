import prisma from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth";

export async function seedExpandedDemo() {
  console.log("=== MERIDIAN Idempotent Demonstration Dataset Seeding ===");

  const demoPassword = process.env.DEMO_USER_PASSWORD?.trim();
  if (!demoPassword || demoPassword.length < 8) {
    throw new Error(
      "DEMO_USER_PASSWORD environment variable is required (minimum 8 characters) to seed local demo accounts."
    );
  }
  const passwordHash = await hashPassword(demoPassword);

  // 1. Ensure Existing Core Accounts
  const coreAccounts = [
    {
      email: "admin@meridian.edu",
      fullName: "Dr. Alistair Vance",
      role: "ADMIN" as const,
      department: "Office of the Registrar & Academic Governance",
    },
    {
      email: "faculty@meridian.edu",
      fullName: "Prof. Eleanor Sterling",
      role: "FACULTY" as const,
      department: "Department of Computer Science & Engineering",
    },
    {
      email: "morris@meridian.edu",
      fullName: "Dr. Arthur Morris",
      role: "FACULTY" as const,
      department: "Department of Mathematics",
    },
    {
      email: "student@meridian.edu",
      fullName: "Julian Thorne",
      role: "STUDENT" as const,
      matriculationNumber: "MER-2026-CS882",
      department: "Department of Computer Science & Engineering",
    },
    {
      email: "student2@meridian.edu",
      fullName: "Clara Oswald",
      role: "STUDENT" as const,
      matriculationNumber: "MER-2026-CS883",
      department: "Department of Computer Science & Engineering",
    },
    {
      email: "marcus@meridian.edu",
      fullName: "Marcus Aurelius",
      role: "STUDENT" as const,
      matriculationNumber: "MER-2026-MT104",
      department: "Department of Mathematics",
    },
  ];

  for (const acc of coreAccounts) {
    const existing = await prisma.user.findUnique({ where: { email: acc.email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          ...acc,
          passwordHash,
        },
      });
      console.log(`Created core account: ${acc.email}`);
    }
  }

  // 2. Add FOUR New Demonstration Student Accounts (Idempotent)
  const newStudents = [
    {
      email: "aarav.shah@meridian.edu",
      fullName: "Aarav Shah",
      matriculationNumber: "MER-2026-CS884",
      department: "Department of Computer Science & Engineering",
      role: "STUDENT" as const,
      courses: ["CS301"],
    },
    {
      email: "isha.patel@meridian.edu",
      fullName: "Isha Patel",
      matriculationNumber: "MER-2026-CS885",
      department: "Department of Computer Science & Engineering",
      role: "STUDENT" as const,
      courses: ["CS301", "MATH210"],
    },
    {
      email: "rohan.mehta@meridian.edu",
      fullName: "Rohan Mehta",
      matriculationNumber: "MER-2026-CS886",
      department: "Department of Computer Science & Engineering",
      role: "STUDENT" as const,
      courses: ["MATH210"],
    },
    {
      email: "ananya.rao@meridian.edu",
      fullName: "Ananya Rao",
      matriculationNumber: "MER-2026-CS887",
      department: "Department of Computer Science & Engineering",
      role: "STUDENT" as const,
      courses: ["CS301", "MATH210"],
    },
  ];

  for (const s of newStudents) {
    let studentUser = await prisma.user.findUnique({ where: { email: s.email } });
    if (!studentUser) {
      studentUser = await prisma.user.create({
        data: {
          email: s.email,
          fullName: s.fullName,
          matriculationNumber: s.matriculationNumber,
          department: s.department,
          role: s.role,
          passwordHash,
        },
      });
      console.log(`Created new student: ${s.fullName} (${s.email})`);
    } else {
      // Ensure password hash is valid
      await prisma.user.update({
        where: { id: studentUser.id },
        data: { passwordHash },
      });
    }

    // Enroll in specified courses
    for (const code of s.courses) {
      const course = await prisma.course.findUnique({ where: { code } });
      if (course) {
        const existingEnrollment = await prisma.courseEnrollment.findUnique({
          where: {
            courseId_studentId: {
              courseId: course.id,
              studentId: studentUser.id,
            },
          },
        });

        if (!existingEnrollment) {
          await prisma.courseEnrollment.create({
            data: {
              courseId: course.id,
              studentId: studentUser.id,
              status: "ENROLLED",
              semester: "Autumn 2026",
              academicYear: "2026-2027",
            },
          });
          console.log(`Enrolled ${s.fullName} in ${code}`);
        }
      }
    }
  }

  // 3. Ensure Courses and Faculty Assignments
  const cs301 = await prisma.course.findUnique({ where: { code: "CS301" } });
  const math210 = await prisma.course.findUnique({ where: { code: "MATH210" } });
  const profSterling = await prisma.user.findUnique({ where: { email: "faculty@meridian.edu" } });
  const drMorris = await prisma.user.findUnique({ where: { email: "morris@meridian.edu" } });

  if (cs301 && profSterling) {
    const existingAssign = await prisma.facultyCourseAssignment.findUnique({
      where: { courseId_facultyId: { courseId: cs301.id, facultyId: profSterling.id } },
    });
    if (!existingAssign) {
      await prisma.facultyCourseAssignment.create({
        data: { courseId: cs301.id, facultyId: profSterling.id, role: "PRIMARY_INSTRUCTOR" },
      });
    }
  }

  if (math210 && drMorris) {
    const existingAssign = await prisma.facultyCourseAssignment.findUnique({
      where: { courseId_facultyId: { courseId: math210.id, facultyId: drMorris.id } },
    });
    if (!existingAssign) {
      await prisma.facultyCourseAssignment.create({
        data: { courseId: math210.id, facultyId: drMorris.id, role: "PRIMARY_INSTRUCTOR" },
      });
    }
  }

  // 4. Update / Create Demonstrations Exams
  const now = new Date();

  // EXAM 1: CS301 Midterm Examination (COMPLETED & PUBLISHED)
  if (cs301) {
    const exam1 = await prisma.exam.findFirst({
      where: { courseId: cs301.id, title: { contains: "Midterm" } },
    });
    if (exam1) {
      await prisma.exam.update({
        where: { id: exam1.id },
        data: {
          title: "Midterm Examination — Distributed Systems",
          status: "COMPLETED",
          isResultPublished: true,
          resultsPublishedAt: exam1.resultsPublishedAt || new Date(now.getTime() - 24 * 3600 * 1000),
        },
      });
      console.log("Exam 1 verified: Midterm Examination — Distributed Systems (COMPLETED/PUBLISHED)");
    }
  }

  // EXAM 2: CS301 Practice Assessment (AVAILABLE NOW / ACTIVE)
  if (cs301 && profSterling) {
    let exam2 = await prisma.exam.findFirst({
      where: { courseId: cs301.id, title: { contains: "Practice Assessment" } },
    });

    const startWindow = new Date(now.getTime() - 15 * 60 * 1000); // 15 mins ago
    const endWindow = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now

    if (!exam2) {
      exam2 = await prisma.exam.create({
        data: {
          courseId: cs301.id,
          createdById: profSterling.id,
          title: "Distributed Systems Practice Assessment",
          description: "45-minute timed formative assessment covering consensus, state machines, and failure detection.",
          durationMinutes: 45,
          startWindow,
          endWindow,
          totalMarks: 50.0,
          passMarks: 20.0,
          status: "ACTIVE",
          isResultPublished: false,
        },
      });
      console.log("Created Exam 2: Distributed Systems Practice Assessment (ACTIVE)");

      // Add 5 realistic questions
      const questionsData = [
        {
          prompt: "In the Raft consensus protocol, what is the minimum quorum size required to elect a leader in a cluster of 5 nodes?",
          type: "MCQ",
          options: ["2 nodes", "3 nodes", "4 nodes", "5 nodes"],
          correctAnswer: "3 nodes",
          points: 10.0,
          unit: "Unit 1: Consensus Protocols",
          difficulty: "EASY",
          orderIndex: 1,
        },
        {
          prompt: "Which of the following are Safety properties rather than Liveness properties in distributed consensus? (Select all that apply)",
          type: "MULTI_SELECT",
          options: [
            "Agreement: No two correct nodes decide on different values",
            "Termination: Eventually every correct node decides on some value",
            "Validity: If a node decides v, then v was proposed by some node",
            "Progress: Messages are eventually delivered"
          ],
          correctAnswer: [
            "Agreement: No two correct nodes decide on different values",
            "Validity: If a node decides v, then v was proposed by some node"
          ],
          points: 10.0,
          unit: "Unit 1: Consensus Protocols",
          difficulty: "MEDIUM",
          orderIndex: 2,
        },
        {
          prompt: "In Basic Paxos, multiple proposers can issue Prepare requests with different proposal numbers simultaneously without violating correctness.",
          type: "TRUE_FALSE",
          options: ["True", "False"],
          correctAnswer: "True",
          points: 10.0,
          unit: "Unit 2: Paxos Variant Architecture",
          difficulty: "MEDIUM",
          orderIndex: 3,
        },
        {
          prompt: "What logical clock mechanism maintains an integer array across N processes to track causal dependencies between distributed events?",
          type: "SHORT_ANSWER",
          options: null,
          correctAnswer: "Vector Clock",
          acceptedAnswers: ["Vector Clock", "Vector Clocks", "Vector Timestamp", "Vector Timestamps"],
          points: 10.0,
          unit: "Unit 3: Time and Ordering",
          difficulty: "EASY",
          orderIndex: 4,
        },
        {
          prompt: "Explain how State Machine Replication (SMR) guarantees linearizable reads and writes during a transient network partition between the leader and follower nodes.",
          type: "ESSAY",
          options: null,
          correctAnswer: null,
          rubricNotes: "1. Leader heartbeat to quorum before acknowledging reads (4pts); 2. Majority quorum commit before client response (3pts); 3. Log matching term invariant (3pts).",
          points: 10.0,
          unit: "Unit 4: Replicated State Machines",
          difficulty: "HARD",
          orderIndex: 5,
        },
      ];

      for (const q of questionsData) {
        await prisma.question.create({
          data: {
            examId: exam2.id,
            prompt: q.prompt,
            type: q.type,
            optionsJson: q.options ? JSON.stringify(q.options) : (q.type === "TRUE_FALSE" ? JSON.stringify(["True", "False"]) : null),
            correctAnswerJson: q.correctAnswer ? JSON.stringify(q.correctAnswer) : null,
            acceptedAnswersJson: q.acceptedAnswers ? JSON.stringify(q.acceptedAnswers) : null,
            points: q.points,
            unit: q.unit,
            difficulty: q.difficulty,
            rubricNotes: q.rubricNotes || null,
            orderIndex: q.orderIndex,
          },
        });
      }
    } else {
      // Update schedule to ensure it is active right now
      await prisma.exam.update({
        where: { id: exam2.id },
        data: {
          startWindow,
          endWindow,
          status: "ACTIVE",
        },
      });
    }
  }

  // EXAM 3: MATH210 Internal Assessment (SCHEDULED / UPCOMING)
  if (math210 && drMorris) {
    let exam3 = await prisma.exam.findFirst({
      where: { courseId: math210.id, title: { contains: "Mathematics Internal Assessment" } },
    });

    const startWindow = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now
    const endWindow = new Date(now.getTime() + 26 * 60 * 60 * 1000); // 26 hours from now

    if (!exam3) {
      exam3 = await prisma.exam.create({
        data: {
          courseId: math210.id,
          createdById: drMorris.id,
          title: "Mathematics Internal Assessment",
          description: "Formal assessment testing linear transformations, orthogonal projections, and spectral theory.",
          durationMinutes: 60,
          startWindow,
          endWindow,
          totalMarks: 50.0,
          passMarks: 20.0,
          status: "SCHEDULED",
          isResultPublished: false,
        },
      });
      console.log("Created Exam 3: Mathematics Internal Assessment (SCHEDULED)");

      const mathQuestions = [
        {
          prompt: "For an upper triangular matrix A with diagonal entries 3, -1, and 5, what are the eigenvalues of A?",
          type: "MCQ",
          options: ["3, -1, 5", "0, 1, 2", "15, -3, 5", "Cannot be determined without off-diagonal elements"],
          correctAnswer: "3, -1, 5",
          points: 10.0,
          unit: "Unit 1: Spectral Theory",
          difficulty: "EASY",
          orderIndex: 1,
        },
        {
          prompt: "Which of the following statements are true for any real orthogonal matrix Q? (Select all that apply)",
          type: "MULTI_SELECT",
          options: [
            "Q transpose equals Q inverse (Q^T = Q^-1)",
            "The columns of Q form an orthonormal basis of R^n",
            "The determinant of Q is always equal to 0",
            "Length of vectors is preserved under transformation by Q"
          ],
          correctAnswer: [
            "Q transpose equals Q inverse (Q^T = Q^-1)",
            "The columns of Q form an orthonormal basis of R^n",
            "Length of vectors is preserved under transformation by Q"
          ],
          points: 10.0,
          unit: "Unit 2: Orthogonality & Gram-Schmidt",
          difficulty: "MEDIUM",
          orderIndex: 2,
        },
        {
          prompt: "Every square matrix with non-zero determinant is invertible.",
          type: "TRUE_FALSE",
          options: ["True", "False"],
          correctAnswer: "True",
          points: 10.0,
          unit: "Unit 1: Determinants & Invertibility",
          difficulty: "EASY",
          orderIndex: 3,
        },
        {
          prompt: "What is the rank of the 3x3 identity matrix?",
          type: "SHORT_ANSWER",
          options: null,
          correctAnswer: "3",
          acceptedAnswers: ["3", "Three", "rank 3"],
          points: 10.0,
          unit: "Unit 1: Vector Spaces & Rank",
          difficulty: "EASY",
          orderIndex: 4,
        },
        {
          prompt: "Formulate the Singular Value Decomposition (SVD) of a matrix A = U Σ V^T. Explain the geometric interpretation of the singular values and how truncation is used in low-rank matrix approximation.",
          type: "ESSAY",
          options: null,
          correctAnswer: null,
          rubricNotes: "1. Definition of U, Σ, V (3pts); 2. Geometric stretch along principal axes (3pts); 3. Eckart-Young-Mirsky low-rank theorem and Frobenius norm optimality (4pts).",
          points: 10.0,
          unit: "Unit 3: Singular Value Decomposition",
          difficulty: "HARD",
          orderIndex: 5,
        },
      ];

      for (const q of mathQuestions) {
        await prisma.question.create({
          data: {
            examId: exam3.id,
            prompt: q.prompt,
            type: q.type,
            optionsJson: q.options ? JSON.stringify(q.options) : (q.type === "TRUE_FALSE" ? JSON.stringify(["True", "False"]) : null),
            correctAnswerJson: q.correctAnswer ? JSON.stringify(q.correctAnswer) : null,
            acceptedAnswersJson: q.acceptedAnswers ? JSON.stringify(q.acceptedAnswers) : null,
            points: q.points,
            unit: q.unit,
            difficulty: q.difficulty,
            rubricNotes: q.rubricNotes || null,
            orderIndex: q.orderIndex,
          },
        });
      }
    }
  }

  // EXAM 4: CS301 Final Assessment — Faculty Draft (DRAFT, editable for Question Studio)
  if (cs301 && profSterling) {
    let exam4 = await prisma.exam.findFirst({
      where: { courseId: cs301.id, title: "CS301 Final Assessment — Faculty Draft" },
    });

    if (!exam4) {
      exam4 = await prisma.exam.create({
        data: {
          courseId: cs301.id,
          createdById: profSterling.id,
          title: "CS301 Final Assessment — Faculty Draft",
          description: "Authoring draft for upcoming end-semester final assessment. Add and configure questions here.",
          durationMinutes: 90,
          startWindow: new Date(now.getTime() + 7 * 24 * 3600 * 1000), // 1 week ahead
          endWindow: new Date(now.getTime() + 7 * 24 * 3600 * 1000 + 3 * 3600 * 1000),
          totalMarks: 30.0,
          passMarks: 12.0,
          status: "DRAFT",
          isResultPublished: false,
        },
      });
      console.log("Created Exam 4: CS301 Final Assessment — Faculty Draft (DRAFT)");

      // Add 2 initial draft questions
      await prisma.question.create({
        data: {
          examId: exam4.id,
          prompt: "Which Byzantine fault tolerant consensus algorithm achieves consensus in 3 phases (Pre-prepare, Prepare, Commit)?",
          type: "MCQ",
          optionsJson: JSON.stringify(["PBFT", "Raft", "Two-Phase Commit", "Gossip Protocol"]),
          correctAnswerJson: JSON.stringify("PBFT"),
          points: 15.0,
          unit: "Unit 5: Byzantine Fault Tolerance",
          difficulty: "MEDIUM",
          orderIndex: 1,
        },
      });

      await prisma.question.create({
        data: {
          examId: exam4.id,
          prompt: "What condition in CAP theorem states that every non-failing node returns a response for every received request?",
          type: "SHORT_ANSWER",
          optionsJson: null,
          correctAnswerJson: JSON.stringify("Availability"),
          acceptedAnswersJson: JSON.stringify(["Availability", "A", "High Availability"]),
          points: 15.0,
          unit: "Unit 1: Foundations",
          difficulty: "EASY",
          orderIndex: 2,
        },
      });
    }
  }

  // 5. Seed Targeted Notifications for Students
  const allStudents = await prisma.user.findMany({ where: { role: "STUDENT" } });
  for (const s of allStudents) {
    // Check if notifications already exist for this student
    const existingNotifCount = await prisma.notification.count({ where: { userId: s.id } });
    if (existingNotifCount === 0) {
      // Seed appropriate notification
      await prisma.notification.create({
        data: {
          userId: s.id,
          title: "Assessment Active: Distributed Systems Practice",
          message: "The formative practice assessment for CS301 is now open for sitting. Test your pre-flight readiness.",
          link: "/student",
          type: "EXAM_AVAILABLE",
          isRead: false,
          relatedEntityType: "Exam",
        },
      });
      await prisma.notification.create({
        data: {
          userId: s.id,
          title: "Schedule Alert: Upcoming Mathematics Internal",
          message: "Mathematics Internal Assessment for MATH210 has been scheduled. Review syllabus units.",
          link: "/student",
          type: "UPCOMING_EXAM",
          isRead: false,
          relatedEntityType: "Exam",
        },
      });
    }
  }

  console.log("=== Idempotent Demo Seeding Completed Successfully ===");
}

// Allow direct execution
if (require.main === module) {
  seedExpandedDemo()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
