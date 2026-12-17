import type { StorybookConfig } from "@storybook/react-vite";

// Builds with the app's vite.config.mts, so aliases, SVG imports and env handling match the app.
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(mdx|js|jsx|ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-links"],
  staticDirs: ["../public"],
  framework: "@storybook/react-vite"
};

export default config;
