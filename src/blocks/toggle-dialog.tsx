import { Trans } from "@lingui/react/macro";
import { useNavigate } from "@tanstack/react-router";
import { useSuspenseToggleUserVerificationFormOptions } from "@/hooks/use-suspense-toggle-user-verification-form-options";
import { useAppForm } from "@/components/tampin/forms/alert-dialog";

export function ToggleDialog() {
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
          <form.Subscribe
            selector={(state) => state.values.user?.isVerified ?? true}
          >
            {(willVerify) => (
              <>
                <form.AlertDialogHeader>
                  <form.AlertDialogTitle>
                    {willVerify ? (
                      <Trans>Verify user?</Trans>
                    ) : (
                      <Trans>Remove verification?</Trans>
                    )}
                  </form.AlertDialogTitle>
                  <form.AlertDialogDescription>
                    {willVerify ? (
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
                    {willVerify ? (
                      <Trans>Verify</Trans>
                    ) : (
                      <Trans>Remove verification</Trans>
                    )}
                  </form.AlertDialogAction>
                </form.AlertDialogFooter>
              </>
            )}
          </form.Subscribe>
        </form.AlertDialogContent>
      </form.AlertDialog>
    </form.AppForm>
  );
}
