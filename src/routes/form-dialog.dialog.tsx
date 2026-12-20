import { createFileRoute } from "@tanstack/react-router";
import { FormDialog } from "@/blocks/form-dialog";
import { loadUser } from "@/loader/loadUser";

export const Route = createFileRoute("/form-dialog/dialog")({
  component: FormDialog,
  async loader({ context }) {
    await loadUser({
      context,
      params: {
        id: "user_00000000000000000000000000",
      },
    });
  },
});
