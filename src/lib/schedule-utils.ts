/**
 * Timezone and Schedule Formatting Utilities for MERIDIAN
 * Institutional Timezone: Asia/Kolkata (IST, UTC+05:30)
 */

export const INSTITUTIONAL_TIMEZONE = "Asia/Kolkata";
export const IST_OFFSET_SUFFIX = "+05:30";

/**
 * Combines a YYYY-MM-DD date string and HH:mm time string in Asia/Kolkata (IST)
 * into an authoritative UTC Date object.
 */
export function parseIstDateTimeToUtc(examDate: string, timeStr: string): Date | null {
  if (!examDate || !timeStr) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = timeMatch[3] ? Number(timeMatch[3]) : 0;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  // Construct ISO-8601 string with explicit +05:30 offset
  const isoWithIstOffset = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T${timeMatch[1]}:${timeMatch[2]}:${String(second).padStart(2, "0")}${IST_OFFSET_SUFFIX}`;
  const parsed = new Date(isoWithIstOffset);
  if (isNaN(parsed.getTime())) return null;

  // Verify calendar day did not overflow (e.g. Feb 30)
  const istParts = getIstDateTimeParts(parsed);
  if (istParts.date !== examDate.trim()) {
    return null;
  }

  return parsed;
}

/**
 * Extracts YYYY-MM-DD and HH:mm components in Asia/Kolkata (IST) from a Date or ISO string.
 */
export function getIstDateTimeParts(dateInput: Date | string): {
  date: string;
  time: string;
  formattedDate: string;
  formattedTime: string;
  formattedDateTime: string;
} {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) {
    return {
      date: "",
      time: "",
      formattedDate: "Invalid Date",
      formattedTime: "",
      formattedDateTime: "Invalid Date",
    };
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: INSTITUTIONAL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }

  const hourNormalized = map.hour === "24" ? "00" : map.hour;
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const timeStr = `${hourNormalized}:${map.minute}`;

  const displayDateFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: INSTITUTIONAL_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const displayTimeFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: INSTITUTIONAL_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const formattedDate = displayDateFormatter.format(date);
  const formattedTime = `${displayTimeFormatter.format(date).toUpperCase()} IST`;

  return {
    date: dateStr,
    time: timeStr,
    formattedDate,
    formattedTime,
    formattedDateTime: `${formattedDate}, ${formattedTime}`,
  };
}

/**
 * Formats an availability window [startWindow, endWindow] in Asia/Kolkata (IST).
 */
export function formatIstScheduleWindow(
  startInput: Date | string,
  endInput: Date | string
): {
  dateLabel: string;
  startTimeLabel: string;
  endTimeLabel: string;
  windowSummary: string;
} {
  const start = getIstDateTimeParts(startInput);
  const end = getIstDateTimeParts(endInput);

  const sameDay = start.date === end.date;
  const dateLabel = sameDay ? start.formattedDate : `${start.formattedDate} – ${end.formattedDate}`;

  return {
    dateLabel,
    startTimeLabel: start.formattedTime,
    endTimeLabel: end.formattedTime,
    windowSummary: sameDay
      ? `${start.formattedDate} • ${start.formattedTime} – ${end.formattedTime}`
      : `${start.formattedDateTime} – ${end.formattedDateTime}`,
  };
}

/**
 * Computes the student-facing examination window state.
 */
export function resolveStudentExamWindowState(
  exam: { status: string; startWindow: Date | string; endWindow: Date | string },
  now: Date = new Date()
): "UPCOMING" | "AVAILABLE_NOW" | "CLOSED" | "HIDDEN" {
  if (exam.status === "DRAFT" || exam.status === "ARCHIVED" || exam.status === "CANCELLED") {
    return "HIDDEN";
  }

  const start = new Date(exam.startWindow);
  const end = new Date(exam.endWindow);

  if (exam.status === "COMPLETED") {
    return "CLOSED";
  }

  if (now < start) {
    return "UPCOMING";
  }

  if (now >= start && now <= end && (exam.status === "SCHEDULED" || exam.status === "ACTIVE")) {
    return "AVAILABLE_NOW";
  }

  if (now > end) {
    return "CLOSED";
  }

  return "UPCOMING";
}
