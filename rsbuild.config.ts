import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/rsbuild";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { linguiMacroSwcPlugin } from "@lingui/swc-plugin/options";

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
  tools: {
    swc: {
      jsc: {
        experimental: {
          plugins: [linguiMacroSwcPlugin()],
        },
      },
    },
    rspack: {
      module: {
        rules: [
          {
            test: /\.po$/,
            use: [
              {
                loader: "@lingui/loader",
                options: {
                  failOnMissing: "catalog",
                  failOnCompileError: true,
                },
              },
            ],
          },
        ],
      },
    },
  },
});
