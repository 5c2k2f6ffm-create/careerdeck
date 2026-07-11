import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/identity/route";
import { studentCookieName } from "@/lib/users/student-identity";

describe("GET /api/identity", () => {
  it("issues a server-owned anonymous student id cookie", async () => {
    const response = await GET(
      new Request("http://localhost/api/identity", {
        headers: new Headers(),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.student.anonymousId).toMatch(/^stu_[a-f0-9]{32}$/);
    expect(body.database.configured).toBe(false);
    expect(response.headers.get("set-cookie")).toContain(studentCookieName);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("reuses a valid server-issued student id", async () => {
    const existing = "stu_0123456789abcdef0123456789abcdef";
    const response = await GET(
      new Request("http://localhost/api/identity", {
        headers: new Headers({
          cookie: `${studentCookieName}=${existing}`,
        }),
      }),
    );
    const body = await response.json();

    expect(body.student.anonymousId).toBe(existing);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
