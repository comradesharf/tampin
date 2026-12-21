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
import { Role } from "@/proto/acme/user/v1/user_pb";

const messages: UpdateUserRequestMessages = {
  user: {
    required: msg`Enter the user’s details.`,
    update_user_id_required: msg`A user ID is required to change verification.`,
    update_user_id_pattern: msg`The user ID must be a valid lookup ID.`,
  },
};

const fallbackMessage = msg`Could not update the user. Please try again.`;

export function useSuspenseToggleUserVerificationFormOptions(
  input: MessageInitShape<typeof GetUserRequestSchema>,
) {
  const { data } = useSuspenseQuery(UserService.method.getUser, input, {
    select({ user }) {
      return {
        isVerified: user?.isVerified,
        defaultValues: {
          user: user && {
            id: user.id || undefined,
            isVerified: user.isVerified,
            allowDeletion: user.allowDeletion ?? false,
            acceptTermsCondition: user.acceptTermsCondition ?? false,
            lastName: user.lastName,
            firstName: user.firstName,
            email: user.email,
            // SSR serialization drops inherited protobuf defaults.
            role: user.role ?? Role.UNSPECIFIED,
            age: user.age ?? 0,
            savingsAmount: user.savingsAmount ?? 0,
            description: user.description,
          },
        } as MessageInitShape<typeof UpdateUserRequestSchema>,
      };
    },
  });
  const transport = useTransport();
  const mutation = useMutation(UserService.method.updateUser, {
    async onSuccess({ user }, _request, _onMutateResult, { client }) {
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
  return {
    ...createMutationFormOptions({
      schema: UpdateUserRequestSchema,
      messages,
      fallback: fallbackMessage,
      validators: ["onSubmit"],
      defaultValues: data.defaultValues,
      mutationFn: mutation.mutateAsync,
    }),
    meta: {
      isVerified: data.isVerified,
    },
  };
}
