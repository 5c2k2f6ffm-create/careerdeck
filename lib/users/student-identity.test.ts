import { describe, expect, it } from "vitest";

import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

describe("student identity", () => {
  it("uses a server-issued anonymous id instead of browser-owned AI counters", () => {
    const id = createAnonymousStudentId();

    expect(id).toMatch(/^stu_[a-f0-9]{32}$/);
    expect(validateAnonymousStudentId(id)).toBe(true);
    expect(validateAnonymousStudentId("localStorage-counter")).toBe(false);
    expect(studentCookieName).toBe("careerdeck_student_id");
  });
});
