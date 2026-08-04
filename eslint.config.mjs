import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "legacy/**",
      "coverage/**",
      ".tools/**",
      ".codex-temp/**",
      ".worktrees/**",
      ".codex-temp-skills-search/**",
      "tmp/**",
    ],
  },
  ...nextVitals,
  ...nextTypeScript,
];

export default eslintConfig;
