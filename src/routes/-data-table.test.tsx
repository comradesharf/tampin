import { createRouterTransport } from "@connectrpc/connect";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute } from "@tanstack/react-router";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./data-table";

const testUsers = [
  {
    id: "user_00000000000000000000000001",
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@example.com",
    role: Role.ADMIN,
    isVerified: true,
    savingsAmount: 1200,
  },
  {
    id: "user_00000000000000000000000002",
    firstName: "Grace",
    lastName: "Hopper",
    email: "grace@example.com",
    role: Role.USER,
    isVerified: false,
    savingsAmount: 450.5,
  },
];

test("data table loads paginated users and toggles empty and error states", async () => {
  const requestedTokens: string[] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      listUsers: ({ pageToken }) => {
        requestedTokens.push(pageToken);
        if (!pageToken) {
          return {
            users: [testUsers[0]],
            nextPageToken: "1",
          };
        }
        return {
          users: [testUsers[1]],
          nextPageToken: "",
        };
      },
    });
  });

  await renderWithRouter({
    transport,
    initialLocation: "/data-table",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "data-table",
        validateSearch: Route.options.validateSearch,
        component: Route.options.component,
      }),
    ],
  });

  await expect.element(page.getByText("Name")).toBeVisible();
  await expect.element(page.getByText("Email")).toBeVisible();
  await expect.element(page.getByText("Role")).toBeVisible();
  await expect.element(page.getByText("Verified")).toBeVisible();
  await expect.element(page.getByText("Savings")).toBeVisible();

  await expect.element(page.getByText("Ada Lovelace")).toBeVisible();
  await expect.element(page.getByText("ada@example.com")).toBeVisible();
  await expect.element(page.getByText("$1,200.00")).toBeVisible();

  await expect.element(page.getByText("Grace Hopper")).toBeVisible();
  await expect.element(page.getByText("grace@example.com")).toBeVisible();
  await expect.element(page.getByText("$450.50")).toBeVisible();
  expect(requestedTokens).toContain("1");

  const errorSwitch = page.getByRole("switch", {
    name: "Simulate next-page error",
  });
  await errorSwitch.click();
  await expect
    .element(page.getByText("Failed to load the next page of users."))
    .toBeVisible();

  const emptySwitch = page.getByRole("switch", { name: "Simulate empty" });
  await emptySwitch.click();
  await expect.element(page.getByText("No results found.")).toBeVisible();
  await expect.element(page.getByText("Ada Lovelace")).not.toBeVisible();
});

test("data table updates AIP-132 order_by and aria-sort from column headers", async () => {
  const requestedOrders: string[] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      listUsers: ({ orderBy }) => {
        requestedOrders.push(orderBy);
        const users = [...testUsers].sort((a, b) => {
          if (orderBy === "savings_amount desc") {
            return b.savingsAmount - a.savingsAmount;
          }
          if (orderBy === "first_name") {
            return a.firstName.localeCompare(b.firstName);
          }
          return a.email.localeCompare(b.email);
        });
        return { users, nextPageToken: "" };
      },
    });
  });

  await renderWithRouter({
    transport,
    initialLocation: "/data-table",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "data-table",
        validateSearch: Route.options.validateSearch,
        component: Route.options.component,
      }),
    ],
  });

  await expect.element(page.getByText("Ada Lovelace")).toBeVisible();

  const savingsHeader = page.getByRole("columnheader", { name: "Savings" });
  await page.getByRole("button", { name: "Savings" }).click();
  await page
    .getByRole("menu", { name: "Savings" })
    .getByRole("menuitem", { name: "Desc" })
    .click();

  await expect
    .element(savingsHeader)
    .toHaveAttribute("aria-sort", "descending");
  expect(requestedOrders).toContain("savings_amount desc");

  const nameHeader = page.getByRole("columnheader", { name: "Name" });
  await page.getByRole("button", { name: "Name" }).click();
  await page
    .getByRole("menu", { name: "Name" })
    .getByRole("menuitem", { name: "Asc" })
    .click();

  await expect
    .element(savingsHeader)
    .toHaveAttribute("aria-sort", "descending");
  await expect.element(nameHeader).toHaveAttribute("aria-sort", "ascending");
  expect(requestedOrders).toContain("savings_amount desc,first_name");

  await page.getByRole("button", { name: "Savings" }).click();
  await page
    .getByRole("menu", { name: "Savings" })
    .getByRole("menuitem", { name: "Clear" })
    .click();

  const getAriaSort = (label: string) =>
    Array.from(document.querySelectorAll("th"))
      .find((th) => th.textContent?.includes(label))
      ?.getAttribute("aria-sort") ?? null;

  await expect.poll(() => getAriaSort("Savings")).toBeNull();
  await expect.element(nameHeader).toHaveAttribute("aria-sort", "ascending");
  expect(requestedOrders.at(-1)).toBe("first_name");

  await page.getByRole("button", { name: "Name" }).click();
  await page
    .getByRole("menu", { name: "Name" })
    .getByRole("menuitem", { name: "Clear" })
    .click();

  await expect.poll(() => getAriaSort("Name")).toBeNull();
  expect(requestedOrders.at(-1)).toBe("");
});
