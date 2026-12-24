export type Role = "ADMIN" | "FACULTY" | "STUDENT";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  matriculationNumber?: string | null;
  department?: string | null;
}

export type QuestionType = "MCQ" | "MULTI_SELECT" | "SHORT_ANSWER" | "ESSAY";

export type ExamStatus = "DRAFT" | "SCHEDULED" | "ACTIVE" | "COMPLETED" | "ARCHIVED";

export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "TIMED_OUT" | "TERMINATED";

export type TelemetryEventType =
  | "HEARTBEAT"
  | "TAB_SWITCH"
  | "WINDOW_BLUR"
  | "RECONNECTED"
  | "PROCTOR_INTERVENTION";

export interface TelemetryPayload {
  attemptId: string;
  eventType: TelemetryEventType;
  details?: Record<string, unknown>;
  isSimulated?: boolean;
}

export interface RuleDefinition {
  key: string;
  title: string;
  description: string;
  defaultValue: string;
  valueType: "number" | "boolean" | "select";
  options?: string[];
}

export const PRESET_EXAM_RULES: RuleDefinition[] = [
  {
    key: "TAB_SWITCH_LIMIT",
    title: "Maximum Tab Switch Allowance",
    description: "Number of blurred window / tab switch events permitted before flagging candidate session.",
    defaultValue: "3",
    valueType: "number",
  },
  {
    key: "ALLOW_BACKTRACKING",
    title: "Allow Backward Question Navigation",
    description: "Permits candidates to revisit and alter previously answered questions in the palette.",
    defaultValue: "true",
    valueType: "boolean",
  },
  {
    key: "SHUFFLE_QUESTIONS",
    title: "Randomize Question Presentation",
    description: "Randomizes the order of questions uniquely per examinee.",
    defaultValue: "true",
    valueType: "boolean",
  },
  {
    key: "AUTO_SUBMIT_ON_EXPIRY",
    title: "Server-Authoritative Auto Submit",
    description: "Automatically freezes and submits student attempt upon clock expiration with zero grace leeway.",
    defaultValue: "true",
    valueType: "boolean",
  },
  {
    key: "HEARTBEAT_TIMEOUT_SECONDS",
    title: "Heartbeat Lost-Connection Threshold",
    description: "Maximum allowable seconds between student heartbeats before alerting proctor console.",
    defaultValue: "45",
    valueType: "number",
  },
];
