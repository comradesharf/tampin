import { afterEach } from "@rstest/core";
import { cleanup } from "@rstest/browser-react/pure";
import "@/styles.css";

afterEach(async () => {
  await cleanup();
});
