import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/coverage/**",
      ".artifacts/**",
      "apps/client-ui/public/sw.js",
      "src-tauri/target/**",
      "src-tauri/gen/**",
      "assets/**",
      "docs/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx,mts,cts}"],
    languageOptions: {
      globals: {
        Buffer: "readonly",
        console: "readonly",
        process: "readonly",
        URL: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly"
      }
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }
      ],
      "max-lines": [
        "error",
        { "max": 280, "skipBlankLines": true, "skipComments": true }
      ]
    }
  },
  {
    files: ["apps/client-ui/**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        URLSearchParams: "readonly",
        window: "readonly",
        document: "readonly",
        navigator: "readonly",
        localStorage: "readonly",
        WebSocket: "readonly",
        MessageEvent: "readonly",
        Location: "readonly"
      }
    }
  }
);
