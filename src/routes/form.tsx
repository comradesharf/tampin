import { createFileRoute } from "@tanstack/react-router";
import { Form } from "@/blocks/form";
import { loadUser } from "@/loader/loadUser";

export const Route = createFileRoute("/form")({
  component: RouteComponent,
  async loader({ context }) {
    await loadUser({
      context,
      params: {
        id: "user_00000000000000000000000000",
      },
    });
  },
});

function RouteComponent() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2">
      <Form />
    </div>
  );
}
