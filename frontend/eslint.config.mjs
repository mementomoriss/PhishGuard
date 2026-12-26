import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Text taken from an analyzed email must only ever reach the page as React text. */
const noRawHtml = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "react/no-danger": "error",
    "react/jsx-no-target-blank": "error",
    "react/forbid-dom-props": [
      "error",
      {
        forbid: [
          {
            propName: "style",
            message: "The CSP blocks inline style attributes. Use classes or SVG geometry attributes.",
          },
        ],
      },
    ],
    "no-restricted-properties": [
      "error",
      { property: "innerHTML", message: "Render email content as text only." },
      { property: "outerHTML", message: "Render email content as text only." },
      { property: "insertAdjacentHTML", message: "Render email content as text only." },
    ],
    "no-restricted-globals": [
      "error",
      { name: "localStorage", message: "Email data must not be written to browser storage." },
      { name: "sessionStorage", message: "Email data must not be written to browser storage." },
    ],
    "no-console": ["error", { allow: ["warn", "error"] }],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  noRawHtml,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
