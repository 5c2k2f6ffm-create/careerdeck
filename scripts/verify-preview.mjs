import { spawn } from "node:child_process";
import path from "node:path";

const port = 3210;
const baseUrl = `http://127.0.0.1:${port}`;
const nextCli = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const htmlRoutes = [
  { path: "/", marker: "home-hero" },
  { path: "/templates", marker: "route-heading" },
  { path: "/dashboard", marker: "resume-grid" },
  { path: "/editor/campus-internship", marker: "editor-layout" },
  { path: "/invite", marker: "invite-page" },
  { path: "/feedback", marker: "feedback-page" },
  { path: "/admin/login", marker: "admin-login-page" },
];

const protectedAdminRoutes = [
  "/admin",
  "/admin/invite-codes",
  "/admin/ai-usage",
  "/admin/feedback",
  "/admin/settings",
];

const child = spawn(
  process.execPath,
  [nextCli, "start", "-H", "127.0.0.1", "-p", String(port)],
  {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => {
  stderr += chunk;
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        return;
      }
    } catch {
      // The server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Preview server did not become ready.\n${stderr}`);
}

async function verifyHtmlRoutes() {
  for (const route of htmlRoutes) {
    const response = await fetch(`${baseUrl}${route.path}`);
    const html = await response.text();

    if (!response.ok) {
      throw new Error(`${route.path} returned HTTP ${response.status}`);
    }

    if (!html.includes(route.marker)) {
      throw new Error(`${route.path} is missing marker: ${route.marker}`);
    }
  }
}

async function verifyProtectedAdminRoutes() {
  for (const route of protectedAdminRoutes) {
    const response = await fetch(`${baseUrl}${route}`, { redirect: "manual" });
    const location = response.headers.get("location") ?? "";

    if (![303, 307, 308].includes(response.status) || !location.includes("/admin/login")) {
      throw new Error(
        `${route} should redirect unauthenticated users to /admin/login, got HTTP ${response.status} ${location}`,
      );
    }
  }
}

async function verifyApis() {
  const aiHealthResponse = await fetch(`${baseUrl}/api/ai/health`);
  const aiHealthBody = await aiHealthResponse.json();
  if (!aiHealthResponse.ok || typeof aiHealthBody.configured !== "boolean") {
    throw new Error("/api/ai/health did not return a safe AI configuration status.");
  }

  const identityResponse = await fetch(`${baseUrl}/api/identity`);
  const identityBody = await identityResponse.json();
  const identityCookie = identityResponse.headers.get("set-cookie") ?? "";

  if (!identityResponse.ok || !identityBody.student?.anonymousId?.startsWith("stu_")) {
    throw new Error("/api/identity did not issue an anonymous student identity.");
  }

  if (
    !identityCookie.includes("careerdeck_student_id") ||
    !identityCookie.toLowerCase().includes("httponly")
  ) {
    throw new Error("/api/identity did not set an HttpOnly student cookie.");
  }

  const inviteResponse = await fetch(`${baseUrl}/api/admin/invite-codes`);
  if (inviteResponse.status !== 401) {
    throw new Error(
      `/api/admin/invite-codes should reject anonymous requests, got HTTP ${inviteResponse.status}.`,
    );
  }

  const feedbackAdminResponse = await fetch(`${baseUrl}/api/admin/feedback`);
  if (feedbackAdminResponse.status !== 401) {
    throw new Error(
      `/api/admin/feedback should reject anonymous requests, got HTTP ${feedbackAdminResponse.status}.`,
    );
  }

  const loginResponse = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "secret" }),
  });

  if (![401, 503].includes(loginResponse.status)) {
    throw new Error(
      `/api/admin/login should either reject invalid credentials or report missing config, got HTTP ${loginResponse.status}.`,
    );
  }

  const loginBody = await loginResponse.text();
  if (
    loginBody.includes("CAREERDECK_SESSION_SECRET") ||
    loginBody.includes("CAREERDECK_OWNER_PASSWORD_HASH") ||
    loginBody.includes("OPENAI_API_KEY")
  ) {
    throw new Error("/api/admin/login leaked server-only environment details.");
  }

  const inviteStatusResponse = await fetch(`${baseUrl}/api/invite/status`);
  const inviteStatusBody = await inviteStatusResponse.json();
  if (!inviteStatusResponse.ok || !inviteStatusBody.student?.anonymousId?.startsWith("stu_")) {
    throw new Error("/api/invite/status did not issue a server-owned student identity.");
  }

  const badInviteResponse = await fetch(`${baseUrl}/api/invite/activate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: "1234" }),
  });
  if (badInviteResponse.status !== 400) {
    throw new Error(`/api/invite/activate should reject malformed codes, got ${badInviteResponse.status}.`);
  }

  const aiResponse = await fetch(`${baseUrl}/api/ai/resume`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ feature: "resume_draft", input: "请优化这段校园经历。" }),
  });
  if (![403, 503].includes(aiResponse.status)) {
    throw new Error(`/api/ai/resume should block AI until quota is available locally, got ${aiResponse.status}.`);
  }

  const aiBody = await aiResponse.text();
  if (aiBody.includes("OPENAI_API_KEY") || aiBody.includes("Authorization")) {
    throw new Error("/api/ai/resume leaked OpenAI server-only details.");
  }

  const invalidFeedbackResponse = await fetch(`${baseUrl}/api/feedback`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "bug", title: "", content: "" }),
  });
  if (invalidFeedbackResponse.status !== 400) {
    throw new Error(`/api/feedback should reject empty feedback, got ${invalidFeedbackResponse.status}.`);
  }
}

try {
  await waitForServer();
  await verifyHtmlRoutes();
  await verifyProtectedAdminRoutes();
  await verifyApis();

  console.log(
    `Verified ${htmlRoutes.length} public routes, ${protectedAdminRoutes.length} protected admin redirects, and 8 API checks at ${baseUrl}.`,
  );
} finally {
  if (!child.killed) {
    child.kill("SIGTERM");
  }
}
