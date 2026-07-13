import { readFile } from "node:fs/promises";
import path from "node:path";

export async function loadLocalEnv(fileName = ".env.local") {
  const envPath = path.join(process.cwd(), fileName);

  try {
    const content = await readFile(envPath, "utf8");

    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex < 1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      let value = trimmed.slice(separatorIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }

    return { loaded: true, path: envPath };
  } catch (error) {
    if (error?.code === "ENOENT") {
      return { loaded: false, path: envPath };
    }

    throw error;
  }
}
