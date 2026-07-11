import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/invite/status/route";
import { studentCookieName } from "@/lib/users/student-identity";

describe("GET /api/invite/status", () => {
  it("returns a server-owned student identity and no client-forged quota when database is missing", async () => {
    const response = await GET(new Request("http://localhost/api/invite/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.student.anonymousId).toMatch(/^stu_[a-f0-9]{32}$/);
    expect(body.database.configured).toBe(false);
    expect(body.databaseRequired).toBe(true);
    expect(body.invite).toBeNull();
    expect(response.headers.get("set-cookie")).toContain(studentCookieName);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(JSON.stringify(body)).not.toContain("codeHash");
  });
});
