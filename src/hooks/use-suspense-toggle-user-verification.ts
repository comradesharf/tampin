import { useAppForm } from "@/components/tampin/forms/alert-dialog";
import {
  createConnectQueryKey,
  useMutation,
  useSuspenseQuery,
  useTransport,
} from "@connectrpc/connect-query";
import {
  GetUserRequestSchema,
  GetUserResponseSchema,
  UpdateUserRequestSchema,
  UserService,
} from "@/proto/acme/user/v1/user_service_pb";
import type { UpdateUserRequestMessages } from "@/proto/acme/user/v1/user_service_lingui";
import { msg } from "@lingui/core/macro";
import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { createMutationFormOptions } from "@/components/tampin/forms/mutation";

const messages: UpdateUserRequestMessages = {
  user: {
    required: msg`Enter the user’s details.`,
    update_user_id_required: msg`A user ID is required to change verification.`,
    update_user_id_pattern: msg`The user ID must be a valid lookup ID.`,
  },
};

const fallbackMessage = msg`Could not update the user. Please try again.`;

export function useSuspenseToggleUserVerificationForm(
  input: MessageInitShape<typeof GetUserRequestSchema>,
) {
  const { data: defaultValues } = useSuspenseQuery(
    UserService.method.getUser,
    input,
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
  const transport = useTransport();
  const mutation = useMutation(UserService.method.updateUser, {
    async onSuccess({ user }, _request, _onMutateResult, { client }) {
      if (!user) {
        throw new Error("UpdateUser response is missing the user");
      }
      const queryKey = createConnectQueryKey({
        cardinality: "finite",
        schema: UserService.method.getUser,
        input,
        transport,
      });
      // A refetch started before the update must not overwrite the new status.
      await client.cancelQueries({
        queryKey,
        exact: true,
      });
      client.setQueryData(queryKey, create(GetUserResponseSchema, { user }));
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
  return useAppForm(options);
}
