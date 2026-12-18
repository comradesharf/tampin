import * as UIDialog from "@/components/ui/dialog";
import { useFormContext } from "@/components/tampin/ui/context";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { submitWithFormErrors } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { XIcon } from "lucide-react";

function isPending(state: { isSubmitting: boolean; isValidating: boolean }) {
  return state.isSubmitting || state.isValidating;
}

function Dialog(
  props: Omit<
    React.ComponentProps<typeof UIDialog.Dialog>,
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
    <UIDialog.Dialog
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

const DialogTrigger = UIDialog.DialogTrigger;

function DialogClose(
  props: Omit<React.ComponentProps<typeof UIDialog.DialogClose>, "type">,
) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UIDialog.DialogClose
          {...props}
          type="button"
          disabled={pending || props.disabled}
        />
      )}
    </form.Subscribe>
  );
}

const DialogOverlay = UIDialog.DialogOverlay;

function DialogContent({
  children,
  className,
  showCloseButton,
  ...props
}: Omit<
  React.ComponentProps<typeof UIDialog.DialogContent>,
  "render" | "onSubmit"
>) {
  const form = useFormContext();

  return (
    <>
      <DialogOverlay />
      <UIDialog.DialogContent
        className={cn(
          "fixed top-1/2 left-1/2 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-[min(var(--radius-4xl),24px)] bg-popover p-6 text-sm text-popover-foreground shadow-xl ring-1 ring-foreground/5 duration-100 outline-none sm:max-w-md dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95",
          className,
        )}
        render={<form />}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (isPending(form.state)) {
            return;
          }
          void submitWithFormErrors(form);
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogClose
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
          </DialogClose>
        )}
      </UIDialog.DialogContent>
    </>
  );
}

const DialogHeader = UIDialog.DialogHeader;

const DialogFooter = UIDialog.DialogFooter;

const DialogTitle = UIDialog.DialogTitle;

const DialogDescription = UIDialog.DialogDescription;

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
};
