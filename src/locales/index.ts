import { setupI18n } from "@lingui/core";
import { messages as en } from "./en/messages.po";

export function createI18n() {
  return setupI18n({ locale: "en", messages: { en } });
}
