import { fileURLToPath } from "node:url";
import { defineConfig } from "@lingui/conf";

export default defineConfig({
  sourceLocale: "en",
  locales: ["en"],
  catalogs: [
    {
      path: "<rootDir>/src/locales/{locale}/messages",
      include: [
        "<rootDir>/src",
        fileURLToPath(
          import.meta
            .resolve("@protovalidate-extensions/protovalidate-lingui/messages"),
        ),
      ],
      exclude: ["**/*.test.*", "**/locales/**"],
    },
  ],
});
