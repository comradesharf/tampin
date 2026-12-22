import { createFileRoute } from "@tanstack/react-router";
import { loadUser } from "@/loader/loadUser";
import {
  ContactMethod,
  NotificationChannel,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Trans, useLingui } from "@lingui/react/macro";
import { MailIcon, PinIcon } from "lucide-react";
import { useSuspenseUpdateUserFormOptions } from "@/hooks/use-suspense-update-user-form-options";
import { useAppForm } from "@/components/tampin/forms/base";

export const Route = createFileRoute("/form")({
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
  const { t } = useLingui();
  const roleItems = [
    { value: Role.ADMIN, label: t`Admin` },
    { value: Role.USER, label: t`User` },
  ];
  const contactMethodItems = [
    { value: ContactMethod.EMAIL, label: t`Email` },
    { value: ContactMethod.SMS, label: t`SMS` },
  ];
  const notificationTopicItems = [
    { value: NotificationTopic.PRODUCT_UPDATES, label: t`Product updates` },
    { value: NotificationTopic.SECURITY_ALERTS, label: t`Security alerts` },
    { value: NotificationTopic.WEEKLY_DIGEST, label: t`Weekly digest` },
  ];
  const notificationChannelItems = [
    { value: NotificationChannel.EMAIL, label: t`Email` },
    { value: NotificationChannel.SMS, label: t`SMS` },
    { value: NotificationChannel.PUSH, label: t`Push` },
  ];
  const formOptions = useSuspenseUpdateUserFormOptions({
    id: "user_00000000000000000000000000",
  });
  const form = useAppForm(formOptions);

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2 py-6">
      <form.AppForm>
        <form.Form className="w-full max-w-2xl">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle>Update User</CardTitle>
              <CardDescription>Update the user's information.</CardDescription>
            </CardHeader>
            <CardContent>
              <form.FormErrors />
              <form.FieldSet className="grid gap-4 md:grid-cols-2">
                <form.AppField name="user.firstName">
                  {(field) => (
                    <field.Field>
                      <field.FieldLabel>
                        <Trans>First Name</Trans>
                      </field.FieldLabel>
                      <field.Input autoFocus />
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
                        <field.SelectTrigger className="w-full">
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
                      <field.FieldError />
                    </field.Field>
                  )}
                </form.AppField>
                <form.AppField name="user.description">
                  {(field) => (
                    <field.Field className="col-span-full">
                      <field.FieldLabel>
                        <Trans>Description</Trans>
                      </field.FieldLabel>
                      <field.Textarea />
                      <field.FieldError />
                    </field.Field>
                  )}
                </form.AppField>
                <form.AppField name="user.contactMethod">
                  {(field) => (
                    <form.FieldSet>
                      <form.FieldLegend variant="label">
                        <Trans>Preferred contact method</Trans>
                      </form.FieldLegend>
                      <field.RadioGroup>
                        {contactMethodItems.map(({ value, label }) => (
                          <field.Field key={value} orientation="horizontal">
                            <field.RadioGroupItem value={value} />
                            <field.RadioGroupLabel value={value}>
                              {label}
                            </field.RadioGroupLabel>
                          </field.Field>
                        ))}
                      </field.RadioGroup>
                      <field.FieldError />
                    </form.FieldSet>
                  )}
                </form.AppField>
                <form.AppField name="user.notificationTopics">
                  {(field) => (
                    <form.FieldSet>
                      <form.FieldLegend variant="label">
                        <Trans>Notification topics</Trans>
                      </form.FieldLegend>
                      <field.CheckboxGroup>
                        {notificationTopicItems.map(({ value, label }) => (
                          <field.Field key={value} orientation="horizontal">
                            <field.CheckboxGroupItem value={value} />
                            <field.CheckboxGroupLabel value={value}>
                              {label}
                            </field.CheckboxGroupLabel>
                          </field.Field>
                        ))}
                      </field.CheckboxGroup>
                      <field.FieldError />
                    </form.FieldSet>
                  )}
                </form.AppField>
                <form.AppField name="user.notificationChannels">
                  {(field) => (
                    <form.FieldSet>
                      <form.FieldLegend variant="label">
                        <Trans>Notification channels</Trans>
                      </form.FieldLegend>
                      <field.ToggleGroup multiple variant="outline">
                        {notificationChannelItems.map(({ value, label }) => (
                          <field.ToggleGroupItem key={value} value={value}>
                            {label}
                          </field.ToggleGroupItem>
                        ))}
                      </field.ToggleGroup>
                      <field.FieldError />
                    </form.FieldSet>
                  )}
                </form.AppField>
                <form.AppField name="user.isPinned">
                  {(field) => (
                    <field.Field className="justify-end">
                      <field.Toggle variant="outline" className="w-fit">
                        <PinIcon aria-hidden="true" />
                        <Trans>Pin user</Trans>
                      </field.Toggle>
                      <field.FieldError />
                    </field.Field>
                  )}
                </form.AppField>
                <form.AppField name="user.allowDeletion">
                  {(field) => (
                    <field.Field
                      className="col-span-full"
                      orientation="horizontal"
                    >
                      <field.Switch />
                      <field.FieldLabel>
                        <Trans>Allow deletion</Trans>
                      </field.FieldLabel>
                      <field.FieldError />
                    </field.Field>
                  )}
                </form.AppField>
                <form.AppField name="user.acceptTermsCondition">
                  {(field) => (
                    <field.Field
                      className="col-span-full"
                      orientation="horizontal"
                    >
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
        </form.Form>
      </form.AppForm>
    </div>
  );
}
