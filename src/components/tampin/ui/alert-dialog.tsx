import * as UIAlertDialog from "@/components/ui/alert-dialog";
import { useFormContext } from "@/components/tampin/ui/context";
import { Block, useNavigate } from "@tanstack/react-router";

function AlertDialog(
  props: Omit<
    React.ComponentProps<typeof UIAlertDialog.AlertDialog>,
    "onOpenChange" | "onOpenChangeComplete"
  >,
) {
  const form = useFormContext();
  const navigate = useNavigate();
  return (
    <form.Subscribe selector={({ isSubmitting }) => [isSubmitting]}>
      {([isSubmitting]) => (
        <Block shouldBlockFn={() => isSubmitting}>
          <UIAlertDialog.AlertDialog
            {...props}
            defaultOpen
            onOpenChange={(_open, eventDetails) => {
              if (isSubmitting) {
                eventDetails.cancel();
              }
            }}
            onOpenChangeComplete={(isOpen) => {
              if (!isOpen) {
                void navigate({ to: ".." });
              }
            }}
          />
        </Block>
      )}
    </form.Subscribe>
  );
}

const AlertDialogTrigger = UIAlertDialog.AlertDialogTrigger;

const AlertDialogOverlay = UIAlertDialog.AlertDialogOverlay;

const AlertDialogContent = UIAlertDialog.AlertDialogContent;

const AlertDialogHeader = UIAlertDialog.AlertDialogHeader;

const AlertDialogFooter = UIAlertDialog.AlertDialogFooter;

const AlertDialogMedia = UIAlertDialog.AlertDialogMedia;

const AlertDialogTitle = UIAlertDialog.AlertDialogTitle;

const AlertDialogDescription = UIAlertDialog.AlertDialogDescription;

function AlertDialogAction(
  props: React.ComponentProps<typeof UIAlertDialog.AlertDialogAction>,
) {
  const form = useFormContext();
  return (
    <form.Subscribe
      selector={(state) => state.isSubmitting || state.isValidating}
    >
      {(pending) => (
        <UIAlertDialog.AlertDialogAction
          {...props}
          disabled={pending || props.disabled}
        />
      )}
    </form.Subscribe>
  );
}

function AlertDialogCancel(
  props: React.ComponentProps<typeof UIAlertDialog.AlertDialogCancel>,
) {
  const form = useFormContext();
  return (
    <form.Subscribe
      selector={(state) => state.isSubmitting || state.isValidating}
    >
      {(pending) => (
        <UIAlertDialog.AlertDialogCancel
          {...props}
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
