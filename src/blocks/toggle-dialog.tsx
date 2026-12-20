import { useSuspenseToggleUserVerificationForm } from "@/hooks/use-suspense-toggle-user-verification";
import { Trans } from "@lingui/react/macro";
import { useSelector } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export function ToggleDialog() {
  const form = useSuspenseToggleUserVerificationForm({
    id: "user_00000000000000000000000000",
  });
  const isSubmitSuccessful = useSelector(
    form.store,
    (state) => state.isSubmitSuccessful,
  );
  const navigate = useNavigate();
  useEffect(() => {
    if (isSubmitSuccessful) {
      void navigate({ to: "..", resetScroll: false, ignoreBlocker: true });
    }
  }, [isSubmitSuccessful, navigate]);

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
