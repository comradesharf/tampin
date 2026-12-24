import { createRouterTransport } from "@connectrpc/connect";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute } from "@tanstack/react-router";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./data-table-sorted";

const testRoles = [
  {
    role: Role.ADMIN,
    name: "Admin",
    description: "Full access to manage users and settings.",
    userCount: 7,
  },
  {
    role: Role.USER,
    name: "User",
    description: "Standard access to view and update own profile.",
    userCount: 18,
  },
];

test("sorted data table loads unpaginated roles and toggles empty and error states", async () => {
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      listRoles: () => ({ roles: testRoles }),
    });
  });

  await renderWithRouter({
    transport,
    initialLocation: "/data-table-sorted",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "data-table-sorted",
        validateSearch: Route.options.validateSearch,
        component: Route.options.component,
      }),
    ],
  });

  await expect
    .element(page.getByRole("columnheader", { name: "Name" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("columnheader", { name: "Role" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("columnheader", { name: "Description" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("columnheader", { name: "Users" }))
    .toBeVisible();

  await expect.element(page.getByText("Admin", { exact: true })).toBeVisible();
  await expect.element(page.getByText("ROLE_ADMIN")).toBeVisible();
  await expect
    .element(page.getByText("Full access to manage users and settings."))
    .toBeVisible();
  await expect.element(page.getByText("7")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Load more" }))
    .not.toBeVisible();

  const errorSwitch = page.getByRole("switch", {
    name: "Simulate error",
  });
  await errorSwitch.click();
  await expect.element(page.getByText("Failed to load roles.")).toBeVisible();

  const emptySwitch = page.getByRole("switch", { name: "Simulate empty" });
  await emptySwitch.click();
  await expect.element(page.getByText("No results found.")).toBeVisible();
  await expect.element(page.getByText("ROLE_ADMIN")).not.toBeVisible();
});

test("sorted data table updates AIP-132 order_by and aria-sort from column headers", async () => {
  const requestedOrders: string[] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      listRoles: ({ orderBy }) => {
        requestedOrders.push(orderBy);
        const roles = [...testRoles].sort((a, b) => {
          if (orderBy === "user_count desc") {
            return b.userCount - a.userCount;
          }
          if (orderBy === "name") {
            return a.name.localeCompare(b.name);
          }
          return a.role - b.role;
        });
        return { roles };
      },
    });
  });

  await renderWithRouter({
    transport,
    initialLocation: "/data-table-sorted",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "data-table-sorted",
        validateSearch: Route.options.validateSearch,
        component: Route.options.component,
      }),
    ],
  });

  await expect.element(page.getByText("ROLE_ADMIN")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Description" }))
    .not.toBeVisible();

  const usersHeader = page.getByRole("columnheader", { name: "Users" });
  await page.getByRole("button", { name: "Users" }).click();
  await page
    .getByRole("menu", { name: "Users" })
    .getByRole("menuitem", { name: "Desc" })
    .click();

  await expect.element(usersHeader).toHaveAttribute("aria-sort", "descending");
  expect(requestedOrders).toContain("user_count desc");

  const nameHeader = page.getByRole("columnheader", { name: "Name" });
  await page.getByRole("button", { name: "Name" }).click();
  await page
    .getByRole("menu", { name: "Name" })
    .getByRole("menuitem", { name: "Asc" })
    .click();

  await expect.element(usersHeader).toHaveAttribute("aria-sort", "descending");
  await expect.element(nameHeader).toHaveAttribute("aria-sort", "ascending");
  expect(requestedOrders).toContain("user_count desc,name");

  await page.getByRole("button", { name: "Users" }).click();
  await page
    .getByRole("menu", { name: "Users" })
    .getByRole("menuitem", { name: "Clear" })
    .click();

  await expect.element(usersHeader).not.toHaveAttribute("aria-sort");
  await expect.element(nameHeader).toHaveAttribute("aria-sort", "ascending");
  expect(requestedOrders.at(-1)).toBe("name");

  await page.getByRole("button", { name: "Name" }).click();
  await page
    .getByRole("menu", { name: "Name" })
    .getByRole("menuitem", { name: "Clear" })
    .click();

  await expect.element(nameHeader).not.toHaveAttribute("aria-sort");
  expect(requestedOrders.at(-1)).toBe("");
});
