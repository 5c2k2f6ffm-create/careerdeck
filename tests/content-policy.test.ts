import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

const shippedDirectories = ["app", "components", "data", "lib"];
const forbiddenPhrases = ["价格", "套餐", "支付", "购买次数", "升级会员"];
const extensions = new Set([".ts", ".tsx", ".css"]);

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (extensions.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

describe("CareerDeck free-product policy", () => {
  it("does not ship paid-product calls to action", async () => {
    const files = (
      await Promise.all(
        shippedDirectories.map((directory) => collectFiles(directory)),
      )
    ).flat();

    for (const file of files) {
      const content = await readFile(file, "utf8");

      for (const phrase of forbiddenPhrases) {
        expect(content, `${phrase} found in ${file}`).not.toContain(phrase);
      }
    }
  });

  it("hides the Next.js dev tools entry in shipped CSS", async () => {
    const css = await readFile(path.join(process.cwd(), "app", "globals.css"), "utf8");

    expect(css).toContain("#next-logo");
    expect(css).toContain('aria-label="Open Next.js Dev Tools"');
    expect(css).toContain("display: none !important");
  });
});
