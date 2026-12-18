import { createFileRoute } from "@tanstack/react-router";
import { FormDialog } from "@/blocks/form-dialog";

export const Route = createFileRoute("/form-dialog/dialog")({
  component: FormDialog,
});
