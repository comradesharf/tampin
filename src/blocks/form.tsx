import * as BaseForm from "@/components/tampin/forms/base";
import { createMutationFormOptions } from "@/components/tampin/forms/mutation";
import { Role } from "@/blocks/proto/acme/user/v1/user_pb";
import {
  GetUserResponseSchema,
  UpdateUserRequestSchema,
  UserService,
} from "@/blocks/proto/acme/user/v1/user_service_pb";
import type { UpdateUserRequestMessages } from "@/blocks/proto/acme/user/v1/user_service_lingui";
import {
  createConnectQueryKey,
  useMutation,
  useSuspenseQuery,
  useTransport,
} from "@connectrpc/connect-query";
import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { msg } from "@lingui/core/macro";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Trans, useLingui } from "@lingui/react/macro";
import { MailIcon } from "lucide-react";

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
      savingsAmount: {
        "double.gte": msg`Savings amount must be zero or greater.`,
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

export function Form() {
  const { t } = useLingui();
  const roleItems = [
    { value: Role.ADMIN, label: t`Admin` },
    { value: Role.USER, label: t`User` },
  ];
  const { data: defaultValues } = useSuspenseQuery(
    UserService.method.getUser,
    { id: "user_00000000000000000000000000" },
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
        input: { id: "user_00000000000000000000000000" },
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
  const form = BaseForm.useAppForm(options);

  return (
    <form.AppForm>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Update User</CardTitle>
          <CardDescription>Update the user's information.</CardDescription>
        </CardHeader>
        <CardContent>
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
                  <field.InputGroup>
                    <field.InputGroupInput
                      autoComplete="email"
                      inputMode="email"
                    />
                    <field.InputGroupAddon>
                      <MailIcon aria-hidden="true" />
                    </field.InputGroupAddon>
                  </field.InputGroup>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.role">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Role</Trans>
                  </field.FieldLabel>
                  <field.Select items={roleItems}>
                    <field.SelectTrigger>
                      <field.SelectValue placeholder={t`Select a role`} />
                    </field.SelectTrigger>
                    <field.SelectContent>
                      {roleItems.map(({ value, label }) => (
                        <field.SelectItem key={value} value={value}>
                          {label}
                        </field.SelectItem>
                      ))}
                    </field.SelectContent>
                  </field.Select>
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
                  <field.InputGroup>
                    <field.InputGroupNumberInput min={0} step={1} />
                    <field.InputGroupAddon align="inline-end">
                      <field.InputGroupText>
                        <Trans>years old</Trans>
                      </field.InputGroupText>
                    </field.InputGroupAddon>
                  </field.InputGroup>
                  <field.FieldDescription>
                    <Trans>Enter a whole number from 0 to 150.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.savingsAmount">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Savings Amount</Trans>
                  </field.FieldLabel>
                  <field.NumberInput
                    min={0}
                    step={1}
                    formatOptions={{
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                      currency: "USD",
                      currencyDisplay: "symbol",
                      style: "currency",
                    }}
                  />
                  <field.FieldDescription>
                    <Trans>Enter an amount of zero or greater.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.description">
              {(field) => (
                <field.Field>
                  <field.FieldLabel>
                    <Trans>Description</Trans>
                  </field.FieldLabel>
                  <field.Textarea />
                  <field.FieldDescription>
                    <Trans>Enter a description.</Trans>
                  </field.FieldDescription>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
            <form.AppField name="user.acceptTermsCondition">
              {(field) => (
                <field.Field orientation="horizontal">
                  <field.Checkbox />
                  <field.FieldContent>
                    <field.FieldLabel>
                      <Trans>I accept the terms and conditions</Trans>
                    </field.FieldLabel>
                    <field.FieldError />
                  </field.FieldContent>
                </field.Field>
              )}
            </form.AppField>
          </form.FieldSet>
        </CardContent>
        <CardFooter className="flex justify-end gap-2 border-t">
          <form.ResetButton variant="outline">
            <Trans>Reset</Trans>
          </form.ResetButton>
          <form.SubmitButton>
            <Trans>Update</Trans>
          </form.SubmitButton>
        </CardFooter>
      </Card>
    </form.AppForm>
  );
}
