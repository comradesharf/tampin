import { createFileRoute } from "@tanstack/react-router";
import { ToggleDialog } from "@/blocks/toggle-dialog";

export const Route = createFileRoute("/alert-dialog")({
  component: RouteComponent,
});

function RouteComponent() {
  return <ToggleDialog />;
}
