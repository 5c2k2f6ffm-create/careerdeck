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

const routes = [
  { path: "/", marker: "免费完成简历，从模板开始" },
  { path: "/templates", marker: "选择适合投递场景的简历结构" },
  { path: "/dashboard", marker: "从清晰的内容结构开始" },
  { path: "/editor/campus-internship", marker: "只读结构预览" },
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

try {
  await waitForServer();

  for (const route of routes) {
    const response = await fetch(`${baseUrl}${route.path}`);
    const html = await response.text();

    if (!response.ok) {
      throw new Error(`${route.path} returned HTTP ${response.status}`);
    }

    if (!html.includes(route.marker)) {
      throw new Error(`${route.path} is missing marker: ${route.marker}`);
    }
  }

  console.log(`Verified ${routes.length} production routes at ${baseUrl}.`);
} finally {
  child.kill();
}
