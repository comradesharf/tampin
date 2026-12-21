import { linguiTools } from "./lingui-tools";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { defineConfig } from "@rstest/core";

export default defineConfig({
  setupFiles: ["./src/test/setup.ts"],
  plugins: [pluginTailwindcss(), pluginReact()],
  tools: linguiTools,
  browser: {
    enabled: true,
    provider: "playwright",
    browser: "chromium",
    headless: true,
  },
});
