import { page } from "@rstest/browser";
import { afterEach, expect, test } from "@rstest/core";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render } from "@testing-library/react";
import { ToggleDialog } from "./toggle-dialog";
import "@/styles.css";

afterEach(cleanup);

test("opens the account deletion dialog and returns home on Cancel", async () => {
  const root = createRootRoute();
  const home = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => <h1>Home</h1>,
  });
  const alert = createRoute({
    getParentRoute: () => root,
    path: "alert-dialog",
    component: ToggleDialog,
  });
  const router = createRouter({
    routeTree: root.addChildren([home, alert]),
    history: createMemoryHistory({ initialEntries: ["/alert-dialog"] }),
  });

  render(<RouterProvider router={router} />);

  const dialog = page.getByRole("alertdialog", {
    name: "Are you absolutely sure?",
  });
  await expect.element(dialog).toBeVisible();
  await expect.element(dialog).toContainText("permanently delete your account");
  await expect
    .element(dialog.getByRole("button", { name: "Continue" }))
    .toBeEnabled();

  await dialog.getByRole("button", { name: "Cancel" }).click();

  await expect
    .element(page.getByRole("heading", { name: "Home" }))
    .toBeVisible();
  await expect.element(dialog).toBeHidden();
});
