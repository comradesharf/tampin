import { linguiMacroSwcPlugin } from "@lingui/swc-plugin/options";

export const linguiTools = {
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
};
