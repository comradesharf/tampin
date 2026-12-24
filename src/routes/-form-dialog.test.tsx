import type { Transport } from "@connectrpc/connect";
import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { renderOverlay } from "@/test/router-utils";
import { Route as FormDialog } from "./form-dialog.dialog";
import { Route as FormDrawer } from "./form-drawer.drawer";
import { Route as FormSheet } from "./form-sheet.sheet";
import {
  ContactMethod,
  NotificationChannel,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { ViolationsSchema } from "@/proto/buf/validate/validate_pb";
import { page } from "@rstest/browser";
import { describe, expect, test } from "@rstest/core";

describe.each([
  { name: "FormDialog", route: FormDialog },
  { name: "FormDrawer", route: FormDrawer },
  { name: "FormSheet", route: FormSheet },
])("$name", ({ route }) => {
  async function renderDialog(transport?: Transport) {
    await renderOverlay(route.options.component!, { transport });
    return page.getByRole("dialog");
  }

  function findFieldByLabel(label: string) {
    const labelEl = Array.from(document.querySelectorAll("label")).find(
      (el) => el.textContent?.trim() === label,
    );
    const id = labelEl?.getAttribute("for");
    const control = id ? document.getElementById(id) : labelEl;
    return control?.closest('[data-slot="field"]') ?? null;
  }

  function fieldContainsText(label: string, message: string) {
    return findFieldByLabel(label)?.textContent?.includes(message) ?? false;
  }

  function alertContainsText(message: string) {
    return Array.from(document.querySelectorAll('[data-slot="alert"]')).some(
      (el) => el.textContent?.includes(message),
    );
  }

  const fields = [
    [
      "First Name",
      "a".repeat(65),
      "Alex",
      "First name must be 64 characters or fewer.",
    ],
    [
      "Last Name",
      "b".repeat(65),
      "Lee",
      "Last name must be 64 characters or fewer.",
    ],
    ["Email", "invalid", "alex@example.com", "Enter a valid email address."],
    ["Age", "151", "150", "Age must be 150 or younger."],
  ] as const;

  test.each(fields)(
    "shows and clears %s errors on change",
    async (label, invalid, valid, message) => {
      const dialog = await renderDialog();
      const input = dialog.getByRole("textbox", { name: label });
      await input.fill(invalid);
      await expect.element(input).toHaveAttribute("aria-invalid", "true");
      await expect.poll(() => fieldContainsText(label, message)).toBe(true);
      await input.fill(valid);
      await expect.element(input).toHaveAttribute("aria-invalid", "false");
      await expect.element(dialog).not.toContainText(message);
    },
  );

  test("shows inline errors and unbound update errors on submit", async () => {
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: () => ({
          user: {
            firstName: "a".repeat(65),
            lastName: "b".repeat(65),
            age: 151,
            email: "invalid",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
      });
    });
    const dialog = await renderDialog(transport);
    await dialog.getByRole("button", { name: "Update" }).click();
    const idError = "A user ID is required to update the user.";
    await expect.element(dialog).toContainText(idError);
    expect(alertContainsText(idError)).toBe(true);
    for (const [label, , , message] of fields) {
      const input = dialog.getByRole("textbox", { name: label });
      await expect.element(input).toHaveAttribute("aria-invalid", "true");
      await expect.poll(() => fieldContainsText(label, message)).toBe(true);
    }
  });

  test("requires a last name only while a first name is present", async () => {
    const dialog = await renderDialog();
    const firstName = dialog.getByRole("textbox", { name: "First Name" });
    const lastName = dialog.getByRole("textbox", { name: "Last Name" });
    const message = "Enter a last name when you provide a first name.";

    await lastName.fill("");
    await expect.element(dialog).toContainText(message);
    await expect.poll(() => fieldContainsText("Last Name", message)).toBe(true);
    await firstName.fill("");
    await expect.element(dialog).not.toContainText(message);
    await firstName.fill("Alex");
    await expect.element(dialog).toContainText(message);
    await lastName.fill("Lee");
    await expect.element(dialog).not.toContainText(message);
  });

  test("blocks client-invalid submissions and sends the corrected email", async () => {
    const emails: string[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "invalid",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          emails.push(user!.email);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const update = dialog.getByRole("button", { name: "Update" });
    const email = dialog.getByRole("textbox", { name: "Email" });
    const message = "Enter a valid email address.";

    await update.click();
    await expect.element(dialog).toContainText(message);
    expect(emails).toEqual([]);

    await email.fill("alex@example.com");
    await expect.element(dialog).not.toContainText(message);
    await update.click();
    await expect.poll(() => emails).toEqual(["alex@example.com"]);
  });

  test("shows inline and unbound server violations and retries unchanged values", async () => {
    let attempts = 0;
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          if (++attempts === 1) {
            throw new ConnectError(
              "Rejected",
              Code.InvalidArgument,
              undefined,
              [
                {
                  desc: ViolationsSchema,
                  value: {
                    violations: [
                      {
                        field: {
                          elements: [{ fieldNumber: 1, fieldName: "user" }],
                        },
                        ruleId: "update_user_email",
                      },
                      {
                        field: {
                          elements: [{ fieldNumber: 1, fieldName: "user" }],
                        },
                        ruleId: "update_user_id_pattern",
                      },
                    ],
                  },
                },
              ],
            );
          }
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const update = dialog.getByRole("button", { name: "Update" });
    const email = dialog.getByRole("textbox", { name: "Email" });
    const message = "Enter a valid email address.";
    const idError = "The user ID must be a valid lookup ID.";

    await update.click();
    await expect.element(email).toHaveAttribute("aria-invalid", "true");
    await expect.element(dialog).toContainText(idError);
    expect(alertContainsText(idError)).toBe(true);
    await expect.poll(() => fieldContainsText("Email", message)).toBe(true);
    await update.click();
    await expect
      .element(page.getByRole("heading", { name: "Home" }))
      .toBeVisible();
    await expect.element(dialog).toBeHidden();
    expect(attempts).toBe(2);
  });

  test("shows a form alert when the server returns no validation details", async () => {
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: () => {
          throw new ConnectError("Internal failure", Code.Internal);
        },
      });
    });
    const dialog = await renderDialog(transport);
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect
      .element(dialog.getByRole("alert"))
      .toContainText("Could not update the user. Please try again.");
    await expect.element(dialog).not.toContainText("Internal failure");
  });

  test("selects a role and submits the updated role", async () => {
    const roles: Role[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          roles.push(user!.role);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const role = dialog.getByRole("combobox", { name: "Role" });
    await expect.element(role).toContainText("User");
    await role.click();
    await page.getByRole("option", { name: "Admin" }).click();
    await expect.element(role).toContainText("Admin");
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect.poll(() => roles).toEqual([Role.ADMIN]);
  });

  test("shows and clears role validation errors when selecting a valid option", async () => {
    const roles: Role[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.UNSPECIFIED,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          roles.push(user!.role);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const role = dialog.getByRole("combobox", { name: "Role" });
    const message = "Select a valid role.";
    const update = dialog.getByRole("button", { name: "Update" });

    await update.click();
    await expect.element(role).toHaveAttribute("aria-invalid", "true");
    await expect.poll(() => fieldContainsText("Role", message)).toBe(true);
    expect(roles).toEqual([]);

    await role.click();
    await page.getByRole("option", { name: "Admin" }).click();
    await expect.element(role).toHaveAttribute("aria-invalid", "false");
    await expect.element(dialog).not.toContainText(message);
    await update.click();
    await expect.poll(() => roles).toEqual([Role.ADMIN]);
  });

  test("selects a preferred contact method and submits it", async () => {
    const contactMethods: ContactMethod[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          contactMethods.push(user!.contactMethod);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const emailOption = dialog.getByRole("radio", { name: "Email" });
    const smsOption = dialog.getByRole("radio", { name: "SMS" });
    await expect.element(emailOption).toHaveAttribute("aria-checked", "true");
    await smsOption.click();
    await expect.element(smsOption).toHaveAttribute("aria-checked", "true");
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect.poll(() => contactMethods).toEqual([ContactMethod.SMS]);
  });

  test("shows and clears contact method validation errors when selecting a valid option", async () => {
    const contactMethods: ContactMethod[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.UNSPECIFIED,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          contactMethods.push(user!.contactMethod);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const smsOption = dialog.getByRole("radio", { name: "SMS" });
    const message = "Select a valid contact method.";
    const update = dialog.getByRole("button", { name: "Update" });

    await update.click();
    await expect.element(dialog).toContainText(message);
    expect(contactMethods).toEqual([]);

    await smsOption.click();
    await expect.element(dialog).not.toContainText(message);
    await update.click();
    await expect.poll(() => contactMethods).toEqual([ContactMethod.SMS]);
  });

  test("selects notification topics and submits them", async () => {
    const notificationTopics: NotificationTopic[][] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          notificationTopics.push(user!.notificationTopics);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const securityAlerts = dialog.getByRole("checkbox", {
      name: "Security alerts",
    });
    const productUpdates = dialog.getByRole("checkbox", {
      name: "Product updates",
    });
    await expect
      .element(securityAlerts)
      .toHaveAttribute("aria-checked", "true");
    await productUpdates.click();
    await expect
      .element(productUpdates)
      .toHaveAttribute("aria-checked", "true");
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect
      .poll(() => notificationTopics)
      .toEqual([
        [NotificationTopic.PRODUCT_UPDATES, NotificationTopic.SECURITY_ALERTS],
      ]);
  });

  test("unchecks all notification topics and submits an empty list", async () => {
    const notificationTopics: NotificationTopic[][] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          },
        }),
        updateUser: ({ user }) => {
          notificationTopics.push(user!.notificationTopics);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const securityAlerts = dialog.getByRole("checkbox", {
      name: "Security alerts",
    });
    await securityAlerts.click();
    await expect
      .element(securityAlerts)
      .toHaveAttribute("aria-checked", "false");
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect.poll(() => notificationTopics).toEqual([[]]);
  });

  test.each([false, true])(
    "toggles allow deletion from %s and submits the boolean",
    async (allowDeletion) => {
      const values: boolean[] = [];
      const transport = createRouterTransport((router) => {
        router.service(UserService, {
          getUser: ({ id }) => ({
            user: {
              id,
              email: "alex@example.com",
              acceptTermsCondition: true,
              role: Role.USER,
              contactMethod: ContactMethod.EMAIL,
              notificationTopics: [NotificationTopic.SECURITY_ALERTS],
              allowDeletion,
            },
          }),
          updateUser: ({ user }) => {
            values.push(user!.allowDeletion);
            return { user };
          },
        });
      });
      const dialog = await renderDialog(transport);
      const toggle = dialog.getByRole("switch", { name: "Allow deletion" });
      await expect
        .element(toggle)
        .toHaveAttribute("aria-checked", String(allowDeletion));
      await toggle.click();
      await expect
        .element(toggle)
        .toHaveAttribute("aria-checked", String(!allowDeletion));
      await dialog.getByRole("button", { name: "Update" }).click();
      await expect.poll(() => values).toEqual([!allowDeletion]);
    },
  );

  test("toggles notification channels and pin user and submits them", async () => {
    const channels: NotificationChannel[][] = [];
    const pinned: boolean[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({
          user: {
            id,
            email: "alex@example.com",
            acceptTermsCondition: true,
            role: Role.USER,
            contactMethod: ContactMethod.EMAIL,
            notificationTopics: [NotificationTopic.SECURITY_ALERTS],
            notificationChannels: [NotificationChannel.EMAIL],
            isPinned: false,
          },
        }),
        updateUser: ({ user }) => {
          channels.push(user!.notificationChannels);
          pinned.push(user!.isPinned);
          return { user };
        },
      });
    });
    const dialog = await renderDialog(transport);
    const pushChannel = dialog.getByRole("button", { name: "Push" });
    const pinUser = dialog.getByRole("button", { name: "Pin user" });
    await pushChannel.click();
    await expect.element(pushChannel).toHaveAttribute("aria-pressed", "true");
    await pinUser.click();
    await expect.element(pinUser).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "Update" }).click();
    await expect
      .poll(() => channels)
      .toEqual([[NotificationChannel.EMAIL, NotificationChannel.PUSH]]);
    await expect.poll(() => pinned).toEqual([true]);
  });

  test("returns home on cancel", async () => {
    const dialog = await renderDialog();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect
      .element(page.getByRole("heading", { name: "Home" }))
      .toBeVisible();
  });
});
