import { describe, it, expect } from "vitest";
import {
  normalizePath,
  isSegmentPrefix,
  matchesRoutePattern,
  resolveActiveNavId,
  getStudentNavItems,
  getFacultyNavItems,
  getAdminNavItems,
  getSectionTitleForPath,
} from "@/lib/navigation";

describe("MERIDIAN Complete Routing & Dedicated Module Navigation Suite", () => {
  const studentItems = getStudentNavItems(2);
  const facultyItems = getFacultyNavItems(1);
  const adminItems = getAdminNavItems(0);

  // 1. Path Normalization
  describe("Path Normalization", () => {
    it("normalizes standard paths", () => {
      expect(normalizePath("/student/performance")).toBe("/student/performance");
    });

    it("strips trailing slashes correctly", () => {
      expect(normalizePath("/student/performance/")).toBe("/student/performance");
      expect(normalizePath("/faculty/")).toBe("/faculty");
      expect(normalizePath("/")).toBe("/");
    });

    it("strips query parameters and URL fragments", () => {
      expect(normalizePath("/student/performance?search=Julian&page=1")).toBe("/student/performance");
      expect(normalizePath("/student#courses")).toBe("/student");
      expect(normalizePath("/faculty/gradebook?courseId=CS301#evaluate")).toBe("/faculty/gradebook");
    });

    it("handles missing leading slash", () => {
      expect(normalizePath("student/re-evaluations")).toBe("/student/re-evaluations");
    });
  });

  // 2. Segment-Aware Prefix Matching
  describe("Segment-Aware Prefix Matching", () => {
    it("matches genuine sub-paths with slash separator", () => {
      expect(isSegmentPrefix("/student/performance", "/student/performance/transcript")).toBe(true);
      expect(isSegmentPrefix("/faculty/courses", "/faculty/courses/cs301")).toBe(true);
    });

    it("rejects arbitrary character prefix matches", () => {
      expect(isSegmentPrefix("/student/performance", "/student/performance-overview")).toBe(false);
      expect(isSegmentPrefix("/student/exam", "/student/examination-hall")).toBe(false);
      expect(isSegmentPrefix("/faculty", "/faculty-portal")).toBe(false);
    });
  });

  // 3. Pattern Matching for Dynamic Routes
  describe("Route Pattern Matching", () => {
    it("matches exact patterns", () => {
      expect(matchesRoutePattern("/student/performance", "/student/performance")).toBe(true);
    });

    it("matches wildcard segments correctly", () => {
      expect(matchesRoutePattern("/student/exam/*", "/student/exam/cmww84k1q000vnki46pkd4292")).toBe(true);
      expect(matchesRoutePattern("/faculty/exams/*/evaluate", "/faculty/exams/exam-123/evaluate")).toBe(true);
      expect(matchesRoutePattern("/faculty/exams/*/evaluate", "/faculty/exams/exam-123")).toBe(false);
    });
  });

  // 4. URL Uniqueness — No Shared/Duplicate Destination Routes
  describe("Navigation Item Route Uniqueness", () => {
    it("guarantees all 9 student navigation items have distinct unique href destinations", () => {
      const hrefs = studentItems.map((i) => i.href);
      const uniqueHrefs = new Set(hrefs);
      expect(uniqueHrefs.size).toBe(9);
      expect(hrefs).not.toContain("#notifications");
      expect(hrefs).not.toContain("/student#courses");
    });

    it("guarantees all 12 faculty navigation items have distinct unique href destinations", () => {
      const hrefs = facultyItems.map((i) => i.href);
      const uniqueHrefs = new Set(hrefs);
      expect(uniqueHrefs.size).toBe(12);
      expect(hrefs).not.toContain("#notifications");
      expect(hrefs).not.toContain("/faculty#exams");
    });

    it("guarantees all 11 admin navigation items have distinct unique href destinations", () => {
      const hrefs = adminItems.map((i) => i.href);
      const uniqueHrefs = new Set(hrefs);
      expect(uniqueHrefs.size).toBe(11);
      expect(hrefs).not.toContain("/admin#students");
    });
  });

  // 5. Student Portal Active Navigation Resolution (All 9 Dedicated Modules)
  describe("Student Portal Dedicated Route Resolution", () => {
    it("1. Dashboard: /student highlights ONLY Dashboard", () => {
      const activeId = resolveActiveNavId(studentItems, "/student");
      expect(activeId).toBe("student-dashboard");
    });

    it("2. My Courses: /student/courses highlights ONLY My Courses", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/courses");
      expect(activeId).toBe("student-courses");
    });

    it("3. Examination Hall: /student/exams highlights ONLY Examination Hall", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/exams");
      expect(activeId).toBe("student-exam-hall");
    });

    it("3b. Examination Hall: /student/exam/[id] runner highlights ONLY Examination Hall", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/exam/cmww84k1q000vnki46pkd4292");
      expect(activeId).toBe("student-exam-hall");
    });

    it("4. Examination History: /student/history highlights ONLY Examination History", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/history");
      expect(activeId).toBe("student-exam-history");
    });

    it("5. My Performance: /student/performance highlights ONLY My Performance", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/performance");
      expect(activeId).toBe("student-performance");

      const inactiveLabels = studentItems
        .filter((item) => item.id !== activeId)
        .map((i) => i.label);
      expect(inactiveLabels).toContain("My Courses");
      expect(inactiveLabels).toContain("Examination History");
      expect(inactiveLabels).toContain("Results");
      expect(inactiveLabels).toContain("Dashboard");
    });

    it("6. Results Directory: /student/results highlights ONLY Results", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/results");
      expect(activeId).toBe("student-results");
    });

    it("6b. Results Scorecard: /student/results/[id] highlights ONLY Results", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/results/cmww84k1q000vnki46pkd4292");
      expect(activeId).toBe("student-results");
    });

    it("7. Re-Evaluations: /student/re-evaluations highlights ONLY Re-Evaluations", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/re-evaluations");
      expect(activeId).toBe("student-reevaluations");
    });

    it("8. Notifications: /student/notifications highlights ONLY Notifications", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/notifications");
      expect(activeId).toBe("student-notifications");
    });

    it("9. Settings: /student/settings highlights ONLY Settings", () => {
      const activeId = resolveActiveNavId(studentItems, "/student/settings");
      expect(activeId).toBe("student-settings");
    });

    it("immunity to query parameters and trailing slashes", () => {
      expect(resolveActiveNavId(studentItems, "/student/performance/?tab=active")).toBe("student-performance");
      expect(resolveActiveNavId(studentItems, "/student/courses/?semester=Autumn")).toBe("student-courses");
      expect(resolveActiveNavId(studentItems, "/student/history?sort=desc")).toBe("student-exam-history");
    });
  });

  // 6. Faculty Portal Active Navigation Resolution (All 12 Dedicated Modules)
  describe("Faculty Portal Dedicated Route Resolution", () => {
    it("1. Overview: /faculty highlights ONLY Overview", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty")).toBe("faculty-overview");
    });

    it("2. My Courses: /faculty/courses highlights ONLY My Courses", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/courses")).toBe("faculty-courses");
    });

    it("3. Students & Rosters: /faculty/students highlights ONLY Students & Rosters", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/students")).toBe("faculty-rosters");
    });

    it("4. Examinations Register: /faculty/examinations highlights ONLY Examinations", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/examinations")).toBe("faculty-exams");
    });

    it("5. Question Bank: /faculty/questions highlights ONLY Question Bank", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/questions")).toBe("faculty-question-bank");
    });

    it("6. Question Papers: /faculty/question-papers highlights ONLY Question Papers", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/question-papers")).toBe("faculty-question-papers");
    });

    it("6b. Question Studio: /faculty/exams/[id] highlights ONLY Question Papers", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/exams/exam-123")).toBe("faculty-question-papers");
    });

    it("7. Evaluation Desk: /faculty/evaluation highlights ONLY Evaluation Desk", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/evaluation")).toBe("faculty-evaluation-desk");
    });

    it("7b. Submission Evaluation: /faculty/evaluate/[id] highlights ONLY Evaluation Desk", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/evaluate/att-123")).toBe("faculty-evaluation-desk");
    });

    it("7c. Exam Evaluation: /faculty/exams/[id]/evaluate highlights ONLY Evaluation Desk", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/exams/exam-123/evaluate")).toBe("faculty-evaluation-desk");
    });

    it("8. Gradebook: /faculty/gradebook highlights ONLY Gradebook", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/gradebook")).toBe("faculty-gradebook");
    });

    it("9. Re-Evaluations: /faculty/re-evaluations highlights ONLY Re-Evaluations", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/re-evaluations")).toBe("faculty-reevaluations");
    });

    it("10. Analytics: /faculty/analytics highlights ONLY Analytics", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/analytics")).toBe("faculty-analytics");
    });

    it("11. Notifications: /faculty/notifications highlights ONLY Notifications", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/notifications")).toBe("faculty-notifications");
    });

    it("12. Settings: /faculty/settings highlights ONLY Settings", () => {
      expect(resolveActiveNavId(facultyItems, "/faculty/settings")).toBe("faculty-settings");
    });
  });

  // 7. Admin Portal Active Navigation Resolution (All 11 Dedicated Modules)
  describe("Admin Portal Dedicated Route Resolution", () => {
    it("1. Overview: /admin highlights ONLY Overview", () => {
      expect(resolveActiveNavId(adminItems, "/admin")).toBe("admin-overview");
    });

    it("2. Students: /admin/students highlights ONLY Students", () => {
      expect(resolveActiveNavId(adminItems, "/admin/students")).toBe("admin-students");
    });

    it("3. Faculty: /admin/faculty highlights ONLY Faculty", () => {
      expect(resolveActiveNavId(adminItems, "/admin/faculty")).toBe("admin-faculty");
    });

    it("4. Courses: /admin/courses highlights ONLY Courses", () => {
      expect(resolveActiveNavId(adminItems, "/admin/courses")).toBe("admin-courses");
    });

    it("5. Examinations: /admin/examinations highlights ONLY Examinations", () => {
      expect(resolveActiveNavId(adminItems, "/admin/examinations")).toBe("admin-exams");
    });

    it("6. Policies: /admin/policies highlights ONLY Policies", () => {
      expect(resolveActiveNavId(adminItems, "/admin/policies")).toBe("admin-policies");
    });

    it("7. Rule History: /admin/rule-history highlights ONLY Rule History", () => {
      expect(resolveActiveNavId(adminItems, "/admin/rule-history")).toBe("admin-rules");
    });

    it("8. Results: /admin/results highlights ONLY Institutional Results", () => {
      expect(resolveActiveNavId(adminItems, "/admin/results")).toBe("admin-results");
    });

    it("9. Analytics: /admin/analytics highlights ONLY Analytics", () => {
      expect(resolveActiveNavId(adminItems, "/admin/analytics")).toBe("admin-analytics");
    });

    it("10. Audit Trail: /admin/audit-logs highlights ONLY Audit Trail", () => {
      expect(resolveActiveNavId(adminItems, "/admin/audit-logs")).toBe("admin-audit-logs");
    });

    it("11. Settings: /admin/settings highlights ONLY Settings", () => {
      expect(resolveActiveNavId(adminItems, "/admin/settings")).toBe("admin-settings");
    });
  });

  // 8. Breadcrumb Section Title Resolution
  describe("Breadcrumb Header Titles", () => {
    it("resolves accurate titles for all student routes", () => {
      expect(getSectionTitleForPath("/student")).toBe("Candidate Examination Hall");
      expect(getSectionTitleForPath("/student/courses")).toBe("Enrolled Academic Courses");
      expect(getSectionTitleForPath("/student/exams")).toBe("Examination Hall & Assessment Runner");
      expect(getSectionTitleForPath("/student/history")).toBe("Candidate Examination History");
      expect(getSectionTitleForPath("/student/performance")).toBe("Academic Performance & Transcript");
      expect(getSectionTitleForPath("/student/results")).toBe("Certified Scorecards & Transcripts");
      expect(getSectionTitleForPath("/student/re-evaluations")).toBe("Re-Evaluation Petitions");
      expect(getSectionTitleForPath("/student/notifications")).toBe("Candidate Communications & Notices");
      expect(getSectionTitleForPath("/student/settings")).toBe("Candidate Profile & Credentials");
    });

    it("resolves accurate titles for all faculty routes", () => {
      expect(getSectionTitleForPath("/faculty")).toBe("Faculty Examination Studio");
      expect(getSectionTitleForPath("/faculty/courses")).toBe("Assigned Courses & Rosters");
      expect(getSectionTitleForPath("/faculty/students")).toBe("Assigned Students & Rosters");
      expect(getSectionTitleForPath("/faculty/examinations")).toBe("Course Examination Register");
      expect(getSectionTitleForPath("/faculty/questions")).toBe("Question Bank & Item Repository");
      expect(getSectionTitleForPath("/faculty/question-papers")).toBe("Question Paper Studio & Blueprints");
      expect(getSectionTitleForPath("/faculty/evaluation")).toBe("Candidate Evaluation Desk");
      expect(getSectionTitleForPath("/faculty/gradebook")).toBe("Course Gradebook");
      expect(getSectionTitleForPath("/faculty/re-evaluations")).toBe("Re-Evaluations Desk");
      expect(getSectionTitleForPath("/faculty/analytics")).toBe("Curricular Analytics");
      expect(getSectionTitleForPath("/faculty/notifications")).toBe("Faculty Communications & Alerts");
      expect(getSectionTitleForPath("/faculty/settings")).toBe("Faculty Profile & Preferences");
    });

    it("resolves accurate titles for all admin routes", () => {
      expect(getSectionTitleForPath("/admin")).toBe("Governance Console");
      expect(getSectionTitleForPath("/admin/students")).toBe("Candidate Cohort Management");
      expect(getSectionTitleForPath("/admin/faculty")).toBe("Academic Faculty & Appointed Examiners");
      expect(getSectionTitleForPath("/admin/courses")).toBe("Curricular Course Catalogue");
      expect(getSectionTitleForPath("/admin/examinations")).toBe("Institutional Examination Register");
      expect(getSectionTitleForPath("/admin/policies")).toBe("Examination Governance & Policies");
      expect(getSectionTitleForPath("/admin/rule-history")).toBe("Examination Rule Audit & Version History");
      expect(getSectionTitleForPath("/admin/results")).toBe("Institutional Results & Certifications");
      expect(getSectionTitleForPath("/admin/analytics")).toBe("University Academic Analytics");
      expect(getSectionTitleForPath("/admin/audit-logs")).toBe("Registry Audit Trail & System Log");
      expect(getSectionTitleForPath("/admin/settings")).toBe("Institutional Governance Settings");
    });
  });
});
