import { createFileRoute } from "@tanstack/react-router";
import { AlertDialogForm } from "@/blocks/alert-dialog-form";

export const Route = createFileRoute("/alert-dialog")({
  component: RouteComponent,
});

function RouteComponent() {
  return <AlertDialogForm />;
}
