import { useAppForm } from "@/components/tampin/forms/dialog";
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
    update_user_id_required: msg`A user ID is required to update the user.`,
    update_user_id_pattern: msg`The user ID must be a valid lookup ID.`,
    update_user_email: msg`Enter a valid email address.`,
    first_name_requires_last_name: msg`Enter a last name when you provide a first name.`,
    $fields: {
      age: { "uint32.lte": msg`Age must be 150 or younger.` },
      firstName: {
        "string.max_len": msg`First name must be 64 characters or fewer.`,
      },
      lastName: {
        "string.max_len": msg`Last name must be 64 characters or fewer.`,
      },
    },
  },
};

const fallbackMessage = msg`Could not update the user. Please try again.`;

const lookup = { id: "user_00000000000000000000000000" };

export function FormDialog() {
  const { data: defaultValues } = useSuspenseQuery(
    UserService.method.getUser,
    lookup,
    {
      select({ user }): MessageInitShape<typeof UpdateUserRequestSchema> {
        return {
          user: user && {
            id: user.id || undefined,
            isVerified: user.isVerified,
            lastName: user.lastName,
            firstName: user.firstName,
            email: user.email,
            // SSR serialization drops inherited protobuf defaults.
            age: user.age ?? 0,
          },
        };
      },
    },
  );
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
    validators: ["onSubmit", "onChange"],
    defaultValues,
    mutationFn: mutation.mutateAsync,
  });
  const form = useAppForm(options);
  return (
    <form.AppForm>
      <form.Dialog>
        <form.DialogContent>
          <form.DialogHeader>
            <form.DialogTitle>
              <Trans>Update user</Trans>
            </form.DialogTitle>
            <form.DialogDescription>
              <Trans>This will update the user's information.</Trans>
            </form.DialogDescription>
          </form.DialogHeader>
          <form.FormErrors />
          <form.FieldSet>
            <form.AppField name="user.firstName">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>First Name</Trans>
                  </field.FieldLabel>
                  <field.Input autoFocus />
                  <field.FieldDescription>
                    <Trans>Use up to 64 characters.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.lastName">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Last Name</Trans>
                  </field.FieldLabel>
                  <field.Input />
                  <field.FieldDescription>
                    <Trans>Use up to 64 characters.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.email">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Email</Trans>
                  </field.FieldLabel>
                  <field.Input autoComplete="email" inputMode="email" />
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.age">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Age</Trans>
                  </field.FieldLabel>
                  <field.NumberInput min={0} step={1} />
                  <field.FieldDescription>
                    <Trans>Enter a whole number from 0 to 150.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
          </form.FieldSet>
          <form.DialogFooter>
            <form.DialogClose>
              <Trans>Cancel</Trans>
            </form.DialogClose>
            <form.SubmitButton>
              <Trans>Update</Trans>
            </form.SubmitButton>
          </form.DialogFooter>
        </form.DialogContent>
      </form.Dialog>
    </form.AppForm>
  );
}
