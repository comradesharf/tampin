import {
  GetUserRequestSchema,
  GetUserResponseSchema,
  UpdateUserRequestSchema,
  UserService,
} from "@/proto/acme/user/v1/user_service_pb";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { createMutationFormOptions } from "@/components/tampin/forms/mutation";
import { useAppForm } from "@/components/tampin/forms/dialog";
import type { UpdateUserRequestMessages } from "@/proto/acme/user/v1/user_service_lingui";
import { msg } from "@lingui/core/macro";
import {
  createConnectQueryKey,
  useMutation,
  useSuspenseQuery,
  useTransport,
} from "@connectrpc/connect-query";
import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { useNavigate } from "@tanstack/react-router";

const messages: UpdateUserRequestMessages = {
  user: {
    required: msg`Enter the user’s details.`,
    update_user_id_required: msg`A user ID is required to update the user.`,
    update_user_id_pattern: msg`The user ID must be a valid lookup ID.`,
    update_user_email: msg`Enter a valid email address.`,
    first_name_requires_last_name: msg`Enter a last name when you provide a first name.`,
    $fields: {
      acceptTermsCondition: {
        "bool.const": msg`Accept the terms and conditions to continue.`,
      },
      age: { "uint32.lte": msg`Age must be 150 or younger.` },
      firstName: {
        "string.max_len": msg`First name must be 64 characters or fewer.`,
      },
      lastName: {
        "string.max_len": msg`Last name must be 64 characters or fewer.`,
      },
      role: {
        "enum.defined_only": msg`Select a valid role.`,
        "enum.not_in": msg`Select a valid role.`,
      },
    },
  },
};

const fallbackMessage = msg`Could not update the user. Please try again.`;

export function useSuspenseUpdateUserForm(
  input: MessageInitShape<typeof GetUserRequestSchema>,
) {
  const { data: defaultValues } = useSuspenseQuery(
    UserService.method.getUser,
    input,
    {
      select({ user }): MessageInitShape<typeof UpdateUserRequestSchema> {
        return {
          user: user && {
            id: user.id || undefined,
            isVerified: user.isVerified,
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
    validators: ["onSubmit", "onChange"],
    defaultValues,
    mutationFn: mutation.mutateAsync,
  });
  return useAppForm(options);
}
