import { I18nProvider } from "@lingui/react";
import { createI18n } from "@/locales";
import { TransportProvider } from "@connectrpc/connect-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { ViolationsSchema } from "@/proto/buf/validate/validate_pb";
import { createMockTransport } from "@/mock-transport";
import { page } from "@rstest/browser";
import { afterEach, describe, expect, test } from "@rstest/core";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { FormDialog } from "../blocks/form-dialog";
import { FormDrawer } from "../blocks/form-drawer";
import "@/styles.css";

describe.each([
  { name: "FormDialog", Component: FormDialog },
  { name: "FormDrawer", Component: FormDrawer },
])("$name", ({ Component }) => {
  afterEach(cleanup);

  function renderDialog(
    transport = createMockTransport(),
    client = new QueryClient(),
  ) {
    const root = createRootRoute();
    const home = createRoute({
      getParentRoute: () => root,
      path: "/",
      component: () => <h1>Home</h1>,
    });
    const edit = createRoute({
      getParentRoute: () => root,
      path: "edit",
      component: Component,
    });
    const router = createRouter({
      routeTree: root.addChildren([home, edit]),
      history: createMemoryHistory({ initialEntries: ["/edit"] }),
    });

    const i18n = createI18n();
    render(
      <QueryClientProvider client={client}>
        <TransportProvider transport={transport}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router} />
          </I18nProvider>
        </TransportProvider>
      </QueryClientProvider>,
    );

    return page.getByRole("dialog");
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
      const dialog = renderDialog();
      const input = dialog.getByRole("textbox", { name: label });
      await input.fill(invalid);
      await expect.element(input).toHaveAttribute("aria-invalid", "true");
      expect(
        screen
          .getByLabelText(label)
          .closest('[data-slot="field"]')
          ?.contains(screen.getByText(message)),
      ).toBe(true);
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
          },
        }),
      });
    });
    const dialog = renderDialog(transport);
    await dialog.getByRole("button", { name: "Update" }).click();
    const idError = "A user ID is required to update the user.";
    await expect.element(dialog).toContainText(idError);
    expect(
      screen.getByText(idError).closest('[data-slot="alert"]'),
    ).toBeTruthy();
    for (const [label, , , message] of fields) {
      const input = dialog.getByRole("textbox", { name: label });
      await expect.element(input).toHaveAttribute("aria-invalid", "true");
      expect(
        screen
          .getByLabelText(label)
          .closest('[data-slot="field"]')
          ?.contains(screen.getByText(message)),
      ).toBe(true);
    }
  });

  test("requires a last name only while a first name is present", async () => {
    const dialog = renderDialog();
    const firstName = dialog.getByRole("textbox", { name: "First Name" });
    const lastName = dialog.getByRole("textbox", { name: "Last Name" });
    const message = "Enter a last name when you provide a first name.";

    await lastName.fill("");
    await expect.element(dialog).toContainText(message);
    expect(
      screen
        .getByLabelText("Last Name")
        .closest('[data-slot="field"]')
        ?.contains(screen.getByText(message)),
    ).toBe(true);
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
          },
        }),
        updateUser: ({ user }) => {
          emails.push(user!.email);
          return { user };
        },
      });
    });
    const dialog = renderDialog(transport);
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
    const dialog = renderDialog(transport);
    const update = dialog.getByRole("button", { name: "Update" });
    const email = dialog.getByRole("textbox", { name: "Email" });
    const message = "Enter a valid email address.";
    const idError = "The user ID must be a valid lookup ID.";

    await update.click();
    await expect.element(email).toHaveAttribute("aria-invalid", "true");
    await expect.element(dialog).toContainText(idError);
    expect(
      screen.getByText(idError).closest('[data-slot="alert"]'),
    ).toBeTruthy();
    expect(
      screen
        .getByLabelText("Email")
        .closest('[data-slot="field"]')
        ?.contains(screen.getByText(message)),
    ).toBe(true);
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
          },
        }),
        updateUser: () => {
          throw new ConnectError("Internal failure", Code.Internal);
        },
      });
    });
    const dialog = renderDialog(transport);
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
          },
        }),
        updateUser: ({ user }) => {
          roles.push(user!.role);
          return { user };
        },
      });
    });
    const dialog = renderDialog(transport);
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
          },
        }),
        updateUser: ({ user }) => {
          roles.push(user!.role);
          return { user };
        },
      });
    });
    const dialog = renderDialog(transport);
    const role = dialog.getByRole("combobox", { name: "Role" });
    const message = "Select a valid role.";
    const update = dialog.getByRole("button", { name: "Update" });

    await update.click();
    await expect.element(role).toHaveAttribute("aria-invalid", "true");
    expect(
      screen
        .getByLabelText("Role")
        .closest('[data-slot="field"]')
        ?.contains(screen.getByText(message)),
    ).toBe(true);
    expect(roles).toEqual([]);

    await role.click();
    await page.getByRole("option", { name: "Admin" }).click();
    await expect.element(role).toHaveAttribute("aria-invalid", "false");
    await expect.element(dialog).not.toContainText(message);
    await update.click();
    await expect.poll(() => roles).toEqual([Role.ADMIN]);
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
              allowDeletion,
            },
          }),
          updateUser: ({ user }) => {
            values.push(user!.allowDeletion);
            return { user };
          },
        });
      });
      const dialog = renderDialog(transport);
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

  test("returns home on cancel", async () => {
    const dialog = renderDialog();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect
      .element(page.getByRole("heading", { name: "Home" }))
      .toBeVisible();
  });
});
