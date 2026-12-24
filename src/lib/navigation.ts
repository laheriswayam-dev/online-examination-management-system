import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  FileText,
  Sliders,
  History,
  Award,
  BarChart3,
  ShieldCheck,
  Settings,
  HelpCircle,
  CheckSquare,
  PenTool,
  RotateCcw,
  Bell,
  LucideIcon,
} from "lucide-react";

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon | any;
  badge?: number;
  /**
   * Matching mode:
   * - "exact": Path must match href exactly (after stripping query string and hash).
   * - "prefix": Path must match href as complete segment prefix.
   */
  matchMode?: "exact" | "prefix";
  /**
   * Route patterns to claim (e.g. dynamic child routes like "/student/exam/*").
   */
  matchPatterns?: string[];
  /**
   * Priority bonus when multiple route patterns could potentially match.
   */
  priority?: number;
}

/**
 * Normalizes a URL path:
 * - Strips query strings (?...)
 * - Strips URL fragments (#...)
 * - Ensures leading slash
 * - Removes trailing slash (except for root "/")
 * - Converts to lower case for case-insensitive matching
 */
export function normalizePath(rawPath: string): string {
  if (!rawPath) return "/";
  let cleaned = rawPath.split("?")[0].split("#")[0].trim();
  if (!cleaned.startsWith("/")) {
    cleaned = "/" + cleaned;
  }
  if (cleaned.length > 1 && cleaned.endsWith("/")) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned.toLowerCase();
}

/**
 * Tests whether base is a segment-aware prefix of full.
 * Example:
 * - isSegmentPrefix("/student/performance", "/student/performance/history") -> true
 * - isSegmentPrefix("/student/performance", "/student/performance-history") -> false
 */
export function isSegmentPrefix(base: string, full: string): boolean {
  const normBase = normalizePath(base);
  const normFull = normalizePath(full);
  if (normBase === normFull) return true;
  if (normBase === "/") return normFull === "/";
  return normFull.startsWith(normBase + "/");
}

/**
 * Matches a route pattern (with optional * wildcard segment) against a pathname.
 */
export function matchesRoutePattern(pattern: string, pathname: string): boolean {
  const normPattern = normalizePath(pattern);
  const normPath = normalizePath(pathname);

  if (normPattern === normPath) return true;

  if (normPattern.includes("*")) {
    const escaped = normPattern
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, "[^/]+");
    const regex = new RegExp(`^${escaped}(/.*)?$`);
    return regex.test(normPath);
  }

  return isSegmentPrefix(normPattern, normPath);
}

/**
 * Calculates a match score for a navigation item given the current pathname.
 * Higher score indicates a better / more specific match. 0 means no match.
 */
export function calculateItemScore(item: NavItemConfig, currentPath: string): number {
  const normPath = normalizePath(currentPath);

  // Pure action or anchor items with no route patterns never match page paths
  if (item.href === "#notifications" || item.href === "#") {
    return 0;
  }

  const normHref = normalizePath(item.href);

  // 1. Direct exact match on href (only if href is NOT an in-page anchor like /student#results)
  if (!item.href.includes("#") && normHref === normPath) {
    return 1000 + normHref.length + (item.priority || 0);
  }

  // 2. Explicit matchPatterns check (dynamic routes & explicit claiming)
  if (item.matchPatterns && item.matchPatterns.length > 0) {
    let bestPatternScore = 0;
    for (const pat of item.matchPatterns) {
      if (matchesRoutePattern(pat, normPath)) {
        const normPat = normalizePath(pat);
        const isExact = normPat === normPath;
        const score = isExact ? 1000 + normPat.length : 500 + normPat.length;
        if (score > bestPatternScore) {
          bestPatternScore = score;
        }
      }
    }
    if (bestPatternScore > 0) {
      return bestPatternScore + (item.priority || 0);
    }
  }

  // 3. Segment-aware prefix matching if explicitly enabled (only if href is NOT an anchor)
  if (item.matchMode === "prefix" && !item.href.includes("#")) {
    if (isSegmentPrefix(normHref, normPath)) {
      return 100 + normHref.length + (item.priority || 0);
    }
  }

  return 0;
}

/**
 * Resolves exactly ONE active navigation item ID from the list of candidates.
 * Returns null if no item matches.
 */
export function resolveActiveNavId(items: NavItemConfig[], currentPath: string): string | null {
  if (!items || items.length === 0) return null;

  let bestId: string | null = null;
  let highestScore = 0;

  for (const item of items) {
    const score = calculateItemScore(item, currentPath);
    if (score > highestScore) {
      highestScore = score;
      bestId = item.id;
    }
  }

  return highestScore > 0 ? bestId : null;
}

/**
 * Student navigation item configuration
 */
export function getStudentNavItems(unreadCount = 0): NavItemConfig[] {
  return [
    {
      id: "student-dashboard",
      label: "Dashboard",
      href: "/student",
      icon: LayoutDashboard,
      matchMode: "exact",
      priority: 10,
    },
    {
      id: "student-courses",
      label: "My Courses",
      href: "/student/courses",
      icon: BookOpen,
      matchMode: "exact",
      matchPatterns: ["/student/courses/*", "/student/courses"],
      priority: 20,
    },
    {
      id: "student-exam-hall",
      label: "Examination Hall",
      href: "/student/exams",
      icon: GraduationCap,
      matchPatterns: ["/student/exams/*", "/student/exams", "/student/exam/*", "/student/exam"],
      priority: 25,
    },
    {
      id: "student-exam-history",
      label: "Examination History",
      href: "/student/history",
      icon: History,
      matchPatterns: ["/student/history/*", "/student/history"],
      priority: 20,
    },
    {
      id: "student-performance",
      label: "My Performance",
      href: "/student/performance",
      icon: BarChart3,
      matchMode: "exact",
      matchPatterns: ["/student/performance"],
      priority: 30,
    },
    {
      id: "student-results",
      label: "Results",
      href: "/student/results",
      icon: Award,
      matchPatterns: ["/student/results/*", "/student/results"],
      priority: 25,
    },
    {
      id: "student-reevaluations",
      label: "Re-Evaluations",
      href: "/student/re-evaluations",
      icon: RotateCcw,
      matchMode: "prefix",
      matchPatterns: ["/student/re-evaluations/*", "/student/re-evaluations"],
      priority: 25,
    },
    {
      id: "student-notifications",
      label: "Notifications",
      href: "/student/notifications",
      icon: Bell,
      matchPatterns: ["/student/notifications/*", "/student/notifications"],
      badge: unreadCount,
      priority: 20,
    },
    {
      id: "student-settings",
      label: "Settings",
      href: "/student/settings",
      icon: Settings,
      matchPatterns: ["/student/settings/*", "/student/settings"],
      priority: 20,
    },
  ];
}

/**
 * Faculty navigation item configuration
 */
export function getFacultyNavItems(unreadCount = 0): NavItemConfig[] {
  return [
    {
      id: "faculty-overview",
      label: "Overview",
      href: "/faculty",
      icon: LayoutDashboard,
      matchMode: "exact",
      priority: 10,
    },
    {
      id: "faculty-courses",
      label: "My Courses",
      href: "/faculty/courses",
      icon: BookOpen,
      matchMode: "exact",
      matchPatterns: ["/faculty/courses"],
      priority: 20,
    },
    {
      id: "faculty-rosters",
      label: "Students & Rosters",
      href: "/faculty/students",
      icon: Users,
      matchPatterns: ["/faculty/students/*", "/faculty/students", "/faculty/courses/*/roster"],
      priority: 25,
    },
    {
      id: "faculty-exams",
      label: "Examinations",
      href: "/faculty/examinations",
      icon: FileText,
      matchPatterns: ["/faculty/examinations/*", "/faculty/examinations", "/faculty/exams/*/proctor"],
      priority: 25,
    },
    {
      id: "faculty-question-bank",
      label: "Question Bank",
      href: "/faculty/questions",
      icon: HelpCircle,
      matchPatterns: ["/faculty/questions/*", "/faculty/questions"],
      priority: 25,
    },
    {
      id: "faculty-question-papers",
      label: "Question Papers",
      href: "/faculty/question-papers",
      icon: CheckSquare,
      matchPatterns: ["/faculty/question-papers/*", "/faculty/question-papers", "/faculty/exams/*"],
      priority: 20,
    },
    {
      id: "faculty-evaluation-desk",
      label: "Evaluation Desk",
      href: "/faculty/evaluation",
      icon: PenTool,
      matchPatterns: ["/faculty/evaluation/*", "/faculty/evaluation", "/faculty/evaluate/*", "/faculty/exams/*/evaluate"],
      priority: 40,
    },
    {
      id: "faculty-gradebook",
      label: "Gradebook",
      href: "/faculty/gradebook",
      icon: Award,
      matchMode: "prefix",
      matchPatterns: ["/faculty/gradebook/*", "/faculty/gradebook"],
      priority: 25,
    },
    {
      id: "faculty-reevaluations",
      label: "Re-Evaluations",
      href: "/faculty/re-evaluations",
      icon: RotateCcw,
      matchMode: "prefix",
      matchPatterns: ["/faculty/re-evaluations/*", "/faculty/re-evaluations"],
      priority: 25,
    },
    {
      id: "faculty-analytics",
      label: "Analytics",
      href: "/faculty/analytics",
      icon: BarChart3,
      matchMode: "prefix",
      matchPatterns: ["/faculty/analytics/*", "/faculty/analytics"],
      priority: 25,
    },
    {
      id: "faculty-notifications",
      label: "Notifications",
      href: "/faculty/notifications",
      icon: Bell,
      matchPatterns: ["/faculty/notifications/*", "/faculty/notifications"],
      badge: unreadCount,
      priority: 20,
    },
    {
      id: "faculty-settings",
      label: "Settings",
      href: "/faculty/settings",
      icon: Settings,
      matchPatterns: ["/faculty/settings/*", "/faculty/settings"],
      priority: 20,
    },
  ];
}

/**
 * Admin navigation item configuration
 */
export function getAdminNavItems(unreadCount = 0): NavItemConfig[] {
  return [
    {
      id: "admin-overview",
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      matchMode: "exact",
      priority: 10,
    },
    {
      id: "admin-students",
      label: "Students",
      href: "/admin/students",
      icon: Users,
      matchPatterns: ["/admin/students/*", "/admin/students"],
      priority: 20,
    },
    {
      id: "admin-faculty",
      label: "Faculty",
      href: "/admin/faculty",
      icon: GraduationCap,
      matchPatterns: ["/admin/faculty/*", "/admin/faculty"],
      priority: 20,
    },
    {
      id: "admin-courses",
      label: "Courses",
      href: "/admin/courses",
      icon: BookOpen,
      matchPatterns: ["/admin/courses/*", "/admin/courses"],
      priority: 20,
    },
    {
      id: "admin-exams",
      label: "Examinations",
      href: "/admin/examinations",
      icon: FileText,
      matchPatterns: ["/admin/examinations/*", "/admin/examinations", "/admin/exams/*", "/admin/exams"],
      priority: 20,
    },
    {
      id: "admin-policies",
      label: "Examination Policies",
      href: "/admin/policies",
      icon: Sliders,
      matchPatterns: ["/admin/policies/*", "/admin/policies"],
      priority: 20,
    },
    {
      id: "admin-rules",
      label: "Rule History",
      href: "/admin/rule-history",
      icon: History,
      matchPatterns: ["/admin/rule-history/*", "/admin/rule-history", "/admin/rules/*", "/admin/rules"],
      priority: 20,
    },
    {
      id: "admin-results",
      label: "Institutional Results",
      href: "/admin/results",
      icon: Award,
      matchPatterns: ["/admin/results/*", "/admin/results"],
      priority: 20,
    },
    {
      id: "admin-analytics",
      label: "Analytics",
      href: "/admin/analytics",
      icon: BarChart3,
      matchPatterns: ["/admin/analytics/*", "/admin/analytics"],
      priority: 20,
    },
    {
      id: "admin-audit-logs",
      label: "Audit Trail",
      href: "/admin/audit-logs",
      icon: ShieldCheck,
      matchPatterns: ["/admin/audit-logs/*", "/admin/audit-logs", "/api/admin/audit-logs"],
      priority: 20,
    },
    {
      id: "admin-settings",
      label: "Settings",
      href: "/admin/settings",
      icon: Settings,
      matchPatterns: ["/admin/settings/*", "/admin/settings"],
      priority: 20,
    },
  ];
}

/**
 * Returns role-appropriate navigation items
 */
export function getNavItemsForRole(role: string, unreadCount = 0): NavItemConfig[] {
  switch (role) {
    case "ADMIN":
      return getAdminNavItems(unreadCount);
    case "FACULTY":
      return getFacultyNavItems(unreadCount);
    case "STUDENT":
      return getStudentNavItems(unreadCount);
    default:
      return [];
  }
}

/**
 * Resolves section title for top header breadcrumbs based on pathname
 */
export function getSectionTitleForPath(pathname: string): string {
  const norm = normalizePath(pathname);
  if (norm.startsWith("/admin/students")) return "Candidate Cohort Management";
  if (norm.startsWith("/admin/faculty")) return "Academic Faculty & Appointed Examiners";
  if (norm.startsWith("/admin/courses")) return "Curricular Course Catalogue";
  if (norm.startsWith("/admin/examinations")) return "Institutional Examination Register";
  if (norm.startsWith("/admin/policies")) return "Examination Governance & Policies";
  if (norm.startsWith("/admin/rule-history")) return "Examination Rule Audit & Version History";
  if (norm.startsWith("/admin/results")) return "Institutional Results & Certifications";
  if (norm.startsWith("/admin/analytics")) return "University Academic Analytics";
  if (norm.startsWith("/admin/audit-logs")) return "Registry Audit Trail & System Log";
  if (norm.startsWith("/admin/settings")) return "Institutional Governance Settings";
  if (norm.startsWith("/admin")) return "Governance Console";

  if (norm.startsWith("/faculty/students")) return "Assigned Students & Rosters";
  if (norm.startsWith("/faculty/examinations")) return "Course Examination Register";
  if (norm.startsWith("/faculty/questions")) return "Question Bank & Item Repository";
  if (norm.startsWith("/faculty/question-papers")) return "Question Paper Studio & Blueprints";
  if (norm.startsWith("/faculty/evaluation")) return "Candidate Evaluation Desk";
  if (norm.startsWith("/faculty/notifications")) return "Faculty Communications & Alerts";
  if (norm.startsWith("/faculty/settings")) return "Faculty Profile & Preferences";
  if (norm.startsWith("/faculty/courses/")) return "Student Roster & Performance";
  if (norm.startsWith("/faculty/courses")) return "Assigned Courses & Rosters";
  if (norm.startsWith("/faculty/gradebook")) return "Course Gradebook";
  if (norm.startsWith("/faculty/analytics")) return "Curricular Analytics";
  if (norm.startsWith("/faculty/re-evaluations")) return "Re-Evaluations Desk";
  if (norm.startsWith("/faculty/exams/") && norm.endsWith("/evaluate")) return "Evaluation Desk";
  if (norm.startsWith("/faculty/exams")) return "Question Studio";
  if (norm.startsWith("/faculty/evaluate")) return "Evaluation Desk";
  if (norm.startsWith("/faculty")) return "Faculty Examination Studio";

  if (norm.startsWith("/student/courses")) return "Enrolled Academic Courses";
  if (norm.startsWith("/student/exams")) return "Examination Hall & Assessment Runner";
  if (norm.startsWith("/student/history")) return "Candidate Examination History";
  if (norm.startsWith("/student/performance")) return "Academic Performance & Transcript";
  if (norm.startsWith("/student/results")) return "Certified Scorecards & Transcripts";
  if (norm.startsWith("/student/re-evaluations")) return "Re-Evaluation Petitions";
  if (norm.startsWith("/student/notifications")) return "Candidate Communications & Notices";
  if (norm.startsWith("/student/settings")) return "Candidate Profile & Credentials";
  if (norm.startsWith("/student/exam")) return "Examination Runner";
  if (norm.startsWith("/student")) return "Candidate Examination Hall";

  return "University Examination System";
}
