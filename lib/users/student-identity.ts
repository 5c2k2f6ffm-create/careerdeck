import { randomBytes } from "node:crypto";

export const studentCookieName = "careerdeck_student_id";

export function createAnonymousStudentId() {
  return `stu_${randomBytes(16).toString("hex")}`;
}

export function validateAnonymousStudentId(input: string) {
  return /^stu_[a-f0-9]{32}$/.test(input);
}
