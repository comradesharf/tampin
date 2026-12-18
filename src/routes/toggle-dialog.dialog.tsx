import { createFileRoute } from "@tanstack/react-router";
import { ToggleDialog } from "@/blocks/toggle-dialog";

export const Route = createFileRoute("/toggle-dialog/dialog")({
  component: ToggleDialog,
});
