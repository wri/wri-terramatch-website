import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettier from "eslint-plugin-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import storybook from "eslint-plugin-storybook";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [".swc/", ".vercel/", ".yarn/", "coverage/", "dist/", "storybook-static/", "src/generated/**/*.ts"]
  },
  js.configs.recommended,
  react.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  eslintConfigPrettier,
  ...storybook.configs["flat/recommended"],
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: { jsx: true }
      },
      globals: { ...globals.browser, ...globals.amd, ...globals.node }
    },
    settings: {
      react: { version: "detect" }
    },
    plugins: {
      "@typescript-eslint": tseslint.plugin,
      prettier,
      "react-hooks": reactHooks,
      "simple-import-sort": simpleImportSort
    },
    rules: {
      "react/display-name": "off",
      "jsx-a11y/click-events-have-key-events": "off",
      "jsx-a11y/no-static-element-interactions": "off",
      "jsx-a11y/no-autofocus": "off",
      "@typescript-eslint/no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-unused-vars": "off",
      "react-hooks/exhaustive-deps": "error",
      "prettier/prettier": ["error", {}, { usePrettierrc: true }],
      // Turned off by eslint-plugin-prettier's recommended config, which has no flat version in v4.
      "arrow-body-style": "off",
      "prefer-arrow-callback": "off",
      "react/react-in-jsx-scope": "off",
      "jsx-a11y/accessible-emoji": "off",
      "react/prop-types": "off",
      "simple-import-sort/imports": "error",
      "jsx-a11y/anchor-is-valid": [
        "error",
        {
          components: ["Link"],
          specialLink: ["hrefLeft", "hrefRight"],
          aspects: ["invalidHref", "preferButton"]
        }
      ]
    }
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-undef": "off"
    }
  }
);
