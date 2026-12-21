import { createRoute } from "@tanstack/react-router";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./form";
import { createRouterTransport } from "@connectrpc/connect";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";

test("card form validates and submits the updated deletion permission", async () => {
  const values: boolean[] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: ({ id }) => ({
        user: {
          id,
          email: "alex@example.com",
          role: Role.USER,
          acceptTermsCondition: false,
          allowDeletion: false,
        },
      }),
      updateUser: ({ user }) => {
        values.push(user!.allowDeletion);
        return { user };
      },
    });
  });
  renderWithRouter({
    transport,
    initialLocation: "/form",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "form",
        component: Route.options.component,
      }),
    ],
  });

  const update = page.getByRole("button", { name: "Update", exact: true });
  await update.click();
  await expect
    .element(page.getByText("Accept the terms and conditions to continue."))
    .toBeVisible();
  expect(values).toEqual([]);
  await page
    .getByRole("checkbox", { name: "I accept the terms and conditions" })
    .click();
  const toggle = page.getByRole("switch", { name: "Allow deletion" });
  await toggle.click();
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  await update.click();
  await expect.poll(() => values).toEqual([true]);
  await toggle.click();
  await update.click();
  await expect.poll(() => values).toEqual([true, false]);
});
