import { createFileRoute } from "@tanstack/react-router";
import { ToggleDialog } from "@/blocks/toggle-dialog";
import { loadUser } from "@/loader/loadUser";

export const Route = createFileRoute("/toggle-dialog/dialog")({
  component: ToggleDialog,
  async loader({ context }) {
    await loadUser({
      context,
      params: {
        id: "user_00000000000000000000000000",
      },
    });
  },
});
