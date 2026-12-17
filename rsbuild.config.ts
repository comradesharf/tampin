import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/rsbuild";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { linguiTools } from "./lingui-tools";

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    pluginTailwindcss(),
    pluginReact({
      reactCompiler: true,
    }),
    tanstackStart(),
  ],
  tools: linguiTools,
});
