import * as UIAlertDialog from "@/components/ui/alert-dialog";
import { useFormContext } from "@/components/tampin/ui/context";
import { useState } from "react";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { submitWithFormErrors } from "@protovalidate-extensions/protovalidate-lingui/tanstack-form";
import { Spinner } from "@/components/ui/spinner";

function isPending(state: { isSubmitting: boolean; isValidating: boolean }) {
  return state.isSubmitting || state.isValidating;
}

function AlertDialog(
  props: Omit<
    React.ComponentProps<typeof UIAlertDialog.AlertDialog>,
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
    <UIAlertDialog.AlertDialog
      defaultOpen
      {...props}
      onOpenChange={(open, details) => {
        if (!open && blockDismissal()) details.cancel();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) void navigate({ to: ".." });
      }}
    />
  );
}

const AlertDialogTrigger = UIAlertDialog.AlertDialogTrigger;

const AlertDialogOverlay = UIAlertDialog.AlertDialogOverlay;

function AlertDialogContent(
  props: Omit<
    React.ComponentProps<typeof UIAlertDialog.AlertDialogContent>,
    "render" | "onSubmit"
  >,
) {
  const form = useFormContext();

  const [failure, setFailure] = useState<{ error: unknown }>();
  if (failure) throw failure.error;

  return (
    <UIAlertDialog.AlertDialogContent
      {...props}
      render={<form />}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isPending(form.state)) return;
        // Expected validation errors stay on the form. Surface unexpected failures to React.
        void submitWithFormErrors(form).catch((error) => setFailure({ error }));
      }}
    />
  );
}

const AlertDialogHeader = UIAlertDialog.AlertDialogHeader;

const AlertDialogFooter = UIAlertDialog.AlertDialogFooter;

const AlertDialogMedia = UIAlertDialog.AlertDialogMedia;

const AlertDialogTitle = UIAlertDialog.AlertDialogTitle;

const AlertDialogDescription = UIAlertDialog.AlertDialogDescription;

function AlertDialogAction(
  props: Omit<
    React.ComponentProps<typeof UIAlertDialog.AlertDialogAction>,
    "type"
  >,
) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UIAlertDialog.AlertDialogAction
          {...props}
          disabled={pending || props.disabled}
          type="submit"
        >
          {pending ? <Spinner /> : null} {props.children as React.ReactNode}
        </UIAlertDialog.AlertDialogAction>
      )}
    </form.Subscribe>
  );
}

function AlertDialogCancel(
  props: Omit<
    React.ComponentProps<typeof UIAlertDialog.AlertDialogCancel>,
    "type"
  >,
) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UIAlertDialog.AlertDialogCancel
          {...props}
          type="button"
          disabled={pending || props.disabled}
        />
      )}
    </form.Subscribe>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger,
};
