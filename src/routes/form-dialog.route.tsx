import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Trans } from "@lingui/react/macro";
import { PencilIcon } from "lucide-react";

export const Route = createFileRoute("/form-dialog")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex h-dvh w-dvw items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px]">
      <Button
        size="sm"
        variant="outline"
        render={
          <Link
            to="/form-dialog/dialog"
            mask={{
              to: "/form-dialog",
            }}
            resetScroll={false}
          />
        }
      >
        <PencilIcon />
        <Trans>Edit</Trans>
      </Button>
      <Outlet />
    </div>
  );
}
