import { describe, it, expect } from "vitest";
import { calculateExamExpiry } from "@/lib/server-timer";

describe("Server-Authoritative Timer Engine", () => {
  it("calculates exact expiry time based on server timestamp and duration", () => {
    const startedAt = new Date("2026-11-25T10:00:00Z");
    const durationMinutes = 60;

    const expiry = calculateExamExpiry(startedAt, durationMinutes);

    expect(expiry.toISOString()).toBe("2026-11-25T11:00:00.000Z");
    expect(expiry.getTime() - startedAt.getTime()).toBe(60 * 60 * 1000);
  });

  it("handles non-integer or short durations correctly", () => {
    const startedAt = new Date("2026-11-25T14:30:00Z");
    const durationMinutes = 15;

    const expiry = calculateExamExpiry(startedAt, durationMinutes);
    expect(expiry.toISOString()).toBe("2026-11-25T14:45:00.000Z");
  });
});
