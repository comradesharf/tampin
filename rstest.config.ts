import { pluginReact } from "@rsbuild/plugin-react";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { defineConfig } from "@rstest/core";

export default defineConfig({
  plugins: [pluginTailwindcss(), pluginReact()],
  browser: {
    enabled: true,
    provider: "playwright",
    browser: "chromium",
    headless: true,
  },
});
