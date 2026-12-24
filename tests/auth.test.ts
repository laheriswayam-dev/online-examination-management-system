import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { LoginSchema, RegisterSchema } from "@/lib/validations";

describe("Authentication Services & Validation", () => {
  it("hashes password with bcrypt salt and verifies accurately", async () => {
    const raw = "ScholasticSecret2026!";
    const hash = await hashPassword(raw);

    expect(hash).not.toBe(raw);
    expect(hash.startsWith("$2")).toBe(true);

    const isValid = await verifyPassword(raw, hash);
    expect(isValid).toBe(true);

    const isInvalid = await verifyPassword("WrongPassword123!", hash);
    expect(isInvalid).toBe(false);
  });

  it("validates login payload with Zod schema", () => {
    const valid = LoginSchema.safeParse({
      email: "examiner@meridian.edu",
      password: "StrongPassword123",
    });
    expect(valid.success).toBe(true);

    const invalidEmail = LoginSchema.safeParse({
      email: "not-an-email",
      password: "123",
    });
    expect(invalidEmail.success).toBe(false);
  });

  it("validates registration schema with institutional roles", () => {
    const faculty = RegisterSchema.safeParse({
      email: "faculty.test@meridian.edu",
      password: "Password123",
      fullName: "Dr. Test Faculty",
      role: "FACULTY",
      department: "Mathematics",
    });
    expect(faculty.success).toBe(true);

    const invalidRole = RegisterSchema.safeParse({
      email: "someone@meridian.edu",
      password: "Password123",
      fullName: "Test User",
      role: "SUPER_GOD_MODE",
      department: "Physics",
    });
    expect(invalidRole.success).toBe(false);
  });
});
