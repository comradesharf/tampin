import * as UISheet from "@/components/ui/sheet";
import {
  isPending,
  useFormContext,
} from "@/components/tampin/forms/ui/context";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { submitWithFormErrors } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";

function Sheet(
  props: Omit<
    React.ComponentProps<typeof UISheet.Sheet>,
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
    <UISheet.Sheet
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

const SheetTrigger = UISheet.SheetTrigger;

function SheetClose(
  props: Omit<React.ComponentProps<typeof UISheet.SheetClose>, "type">,
) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UISheet.SheetClose
          {...props}
          type="button"
          disabled={pending || props.disabled}
        />
      )}
    </form.Subscribe>
  );
}

function SheetContent({
  children,
  showCloseButton = true,
  ...props
}: Omit<
  React.ComponentProps<typeof UISheet.SheetContent>,
  "render" | "onSubmit"
>) {
  const form = useFormContext();

  return (
    <UISheet.SheetContent
      {...props}
      showCloseButton={false}
      render={<form />}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isPending(form.state)) {
          return;
        }
        void submitWithFormErrors(form);
      }}
    >
      {children}
      {showCloseButton && (
        <SheetClose
          render={
            <Button
              variant="ghost"
              className="absolute top-4 right-4 bg-secondary"
              size="icon-sm"
            />
          }
        >
          <XIcon />
          <span className="sr-only">Close</span>
        </SheetClose>
      )}
    </UISheet.SheetContent>
  );
}

export { Sheet, SheetClose, SheetContent, SheetTrigger };
export {
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
