import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [".next/**", "legacy/**", "coverage/**", ".tools/**"],
  },
  ...nextVitals,
  ...nextTypeScript,
];

export default eslintConfig;
