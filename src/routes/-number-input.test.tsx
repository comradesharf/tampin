import { createRouterTransport } from "@connectrpc/connect";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute } from "@tanstack/react-router";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./number-input";

test("number input demo renders standalone inputs, steps values, and shows states", async () => {
  await renderWithRouter({
    transport: createRouterTransport(() => {}),
    initialLocation: "/number-input",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "number-input",
        component: Route.options.component,
      }),
    ],
  });

  const qty = page.getByRole("textbox", { name: "Quantity" });
  await expect.element(qty).toHaveValue("10");

  const weight = page.getByRole("textbox", { name: "Weight (grouped)" });
  await expect.element(weight).toHaveValue("1,234.5");
  await expect.element(page.getByText("kg", { exact: true })).toBeVisible();

  const minorUnits = page.getByRole("textbox", {
    name: "Amount (bigint minor units)",
  });
  await expect.element(minorUnits).toHaveValue("$123.45");
  await expect.element(page.getByText("12345n")).toBeVisible();

  await minorUnits.click();
  await page.keyboard.press("ArrowUp");
  await minorUnits.blur();
  await expect.element(minorUnits).toHaveValue("$123.95");
  await expect.element(page.getByText("12395n")).toBeVisible();

  await expect
    .element(page.getByRole("textbox", { name: "Disabled" }))
    .toBeDisabled();
  await expect
    .element(page.getByRole("textbox", { name: "Read-only" }))
    .toHaveAttribute("readonly");
  await expect
    .element(page.getByRole("textbox", { name: "Invalid" }))
    .toHaveAttribute("aria-invalid", "true");
});

test("number input demo switches locale formatting live", async () => {
  await renderWithRouter({
    transport: createRouterTransport(() => {}),
    initialLocation: "/number-input",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "number-input",
        component: Route.options.component,
      }),
    ],
  });

  const weight = page.getByRole("textbox", { name: "Weight (grouped)" });
  await expect.element(weight).toHaveValue("1,234.5");

  await page.getByRole("combobox", { name: "Locale" }).click();
  await page.getByRole("option", { name: "de-DE" }).click();

  await expect.element(weight).toHaveValue("1.234,5");
});
