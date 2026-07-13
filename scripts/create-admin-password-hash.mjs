import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const keyLength = 64;
const password = process.env.CAREERDECK_ADMIN_PASSWORD ?? process.argv[2];

if (!password || password.length < 8) {
  console.error(
    [
      "Usage:",
      "  CAREERDECK_ADMIN_PASSWORD=\"your-long-password\" node scripts/create-admin-password-hash.mjs",
      "",
      "The password must be at least 8 characters. The script prints only the hash.",
    ].join("\n"),
  );
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const derivedKey = await scryptAsync(password, salt, keyLength);

console.log(`scrypt:${salt}:${derivedKey.toString("hex")}`);
