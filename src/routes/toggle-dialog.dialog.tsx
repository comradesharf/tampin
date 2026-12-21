import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { loadUser } from "@/loader/loadUser";
import { Trans } from "@lingui/react/macro";
import { useSuspenseToggleUserVerificationFormOptions } from "@/hooks/use-suspense-toggle-user-verification-form-options";
import { useAppForm } from "@/components/tampin/forms/alert-dialog";

export const Route = createFileRoute("/toggle-dialog/dialog")({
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
  const formOptions = useSuspenseToggleUserVerificationFormOptions({
    id: "user_00000000000000000000000000",
  });
  const navigate = useNavigate();
  const form = useAppForm({
    ...formOptions,
    async onSubmit(values) {
      await formOptions.onSubmit(values);
      await navigate({
        to: "..",
        ignoreBlocker: true,
        resetScroll: false,
      });
    },
  });

  return (
    <form.AppForm>
      <form.AlertDialog>
        <form.AlertDialogContent>
          <form.AlertDialogHeader>
            <form.AlertDialogTitle>
              {!formOptions.meta.isVerified ? (
                <Trans>Verify user?</Trans>
              ) : (
                <Trans>Remove verification?</Trans>
              )}
            </form.AlertDialogTitle>
            <form.AlertDialogDescription>
              {!formOptions.meta.isVerified ? (
                <Trans>This will mark the user as verified.</Trans>
              ) : (
                <Trans>This will mark the user as unverified.</Trans>
              )}
            </form.AlertDialogDescription>
          </form.AlertDialogHeader>
          <form.FormErrors />
          <form.AlertDialogFooter>
            <form.AlertDialogCancel>
              <Trans>Cancel</Trans>
            </form.AlertDialogCancel>
            <form.AlertDialogAction>
              {!formOptions.meta.isVerified ? (
                <Trans>Verify</Trans>
              ) : (
                <Trans>Remove verification</Trans>
              )}
            </form.AlertDialogAction>
          </form.AlertDialogFooter>
        </form.AlertDialogContent>
      </form.AlertDialog>
    </form.AppForm>
  );
}
