import { createFileRoute } from "@tanstack/react-router";
import { FormDrawer } from "@/blocks/form-drawer";
import { loadUser } from "@/loader/loadUser";

export const Route = createFileRoute("/form-drawer/drawer")({
  component: FormDrawer,
  async loader({ context }) {
    await loadUser({
      context,
      params: {
        id: "user_00000000000000000000000000",
      },
    });
  },
});
