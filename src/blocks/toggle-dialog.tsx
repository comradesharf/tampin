import { useAppForm } from "@/components/tampin/forms/alert-dialog";
import {
  createConnectQueryKey,
  useMutation,
  useSuspenseQuery,
  useTransport,
} from "@connectrpc/connect-query";
import {
  GetUserResponseSchema,
  UpdateUserRequestSchema,
  UserService,
} from "@/blocks/proto/acme/user/v1/user_service_pb";
import type { UpdateUserRequestMessages } from "@/blocks/proto/acme/user/v1/user_service_lingui";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { createMutationFormOptions } from "@/components/tampin/forms/mutation";
import { useNavigate } from "@tanstack/react-router";

const messages: UpdateUserRequestMessages = {
  user: {
    required: msg`Enter the user’s details.`,
    update_user_id_required: msg`A user ID is required to change verification.`,
    update_user_id_pattern: msg`The user ID must be a valid lookup ID.`,
  },
};

const fallbackMessage = msg`Could not update the user. Please try again.`;

const lookup = { id: "user_00000000000000000000000000" };

export function ToggleDialog() {
  const { data: defaultValues } = useSuspenseQuery(
    UserService.method.getUser,
    lookup,
    {
      select({ user }): MessageInitShape<typeof UpdateUserRequestSchema> {
        return {
          user: user && {
            id: user.id,
            isVerified: !user.isVerified,
          },
        };
      },
    },
  );

  const willVerify = defaultValues.user?.isVerified ?? true;

  const transport = useTransport();
  const navigate = useNavigate();
  const mutation = useMutation(UserService.method.updateUser, {
    async onSuccess({ user }, _request, _onMutateResult, { client }) {
      if (!user) {
        throw new Error("UpdateUser response is missing the user");
      }
      const queryKey = createConnectQueryKey({
        cardinality: "finite",
        schema: UserService.method.getUser,
        input: lookup,
        transport,
      });
      // A refetch started before the update must not overwrite the new status.
      await client.cancelQueries({
        queryKey,
        exact: true,
      });
      client.setQueryData(queryKey, create(GetUserResponseSchema, { user }));
      await navigate({
        to: "..",
        resetScroll: false,
        ignoreBlocker: true,
      });
    },
  });
  const options = createMutationFormOptions({
    schema: UpdateUserRequestSchema,
    messages,
    fallback: fallbackMessage,
    validators: ["onSubmit"],
    defaultValues,
    mutationFn: mutation.mutateAsync,
  });
  const form = useAppForm(options);
  return (
    <form.AppForm>
      <form.AlertDialog>
        <form.AlertDialogContent>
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
        </form.AlertDialogContent>
      </form.AlertDialog>
    </form.AppForm>
  );
}
