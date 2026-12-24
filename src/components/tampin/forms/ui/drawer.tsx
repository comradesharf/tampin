import * as UIDrawer from "@/components/ui/drawer";
import {
  isPending,
  useFormContext,
} from "@/components/tampin/forms/ui/context";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { submitWithFormErrors } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";

function Drawer(
  props: Omit<
    React.ComponentProps<typeof UIDrawer.Drawer>,
    "onOpenChange" | "onOpenChangeComplete"
  >,
) {
  const form = useFormContext();
  const navigate = useNavigate();
  // Read the live store even before React commits the disabled buttons.
  const blockDismissal = () => isPending(form.state);
  useBlocker({
    shouldBlockFn: blockDismissal,
    enableBeforeUnload: blockDismissal,
  });

  return (
    <UIDrawer.Drawer
      defaultOpen
      {...props}
      onOpenChange={(open, details) => {
        if (!open && blockDismissal()) {
          details.cancel();
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          void navigate({ to: ".." });
        }
      }}
    />
  );
}

const DrawerTrigger = UIDrawer.DrawerTrigger;

function DrawerClose(
  props: Omit<React.ComponentProps<typeof UIDrawer.DrawerClose>, "type">,
) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UIDrawer.DrawerClose
          {...props}
          type="button"
          disabled={pending || props.disabled}
        />
      )}
    </form.Subscribe>
  );
}

function DrawerContent(
  props: Omit<
    React.ComponentProps<typeof UIDrawer.DrawerContent>,
    "render" | "onSubmit"
  >,
) {
  const form = useFormContext();

  return (
    <UIDrawer.DrawerContent
      {...props}
      render={<form />}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isPending(form.state)) {
          return;
        }
        void submitWithFormErrors(form);
      }}
    />
  );
}

export { Drawer, DrawerClose, DrawerContent, DrawerTrigger };
export {
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTitle,
} from "@/components/ui/drawer";
