import { createRouterTransport } from "@connectrpc/connect";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute } from "@tanstack/react-router";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./formatters";

test("formatters demo renders numbers, timestamps, ranges, fallbacks, and useFormatter output", async () => {
  await renderWithRouter({
    transport: createRouterTransport(() => {}),
    initialLocation: "/formatters",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "formatters",
        component: Route.options.component,
      }),
    ],
  });

  await expect
    .element(page.getByTestId("fmt-decimal"))
    .toHaveText("1,234,567.89");
  await expect
    .element(page.getByTestId("fmt-currency"))
    .toHaveText("$1,234.50");
  await expect.element(page.getByTestId("fmt-percent")).toHaveText("12.5%");
  await expect
    .element(page.getByTestId("fmt-bigint"))
    .toHaveText("9,007,199,254,740,993");
  await expect
    .element(page.getByTestId("fmt-number-fallback"))
    .toHaveText("-- / Invalid");
  await expect
    .element(page.getByTestId("fmt-inverted-fallback"))
    .toHaveText("Inverted");

  await expect
    .element(page.getByTestId("fmt-timestamp"))
    .toHaveAttribute("datetime", "2026-12-12T10:30:00.000Z");
  await expect
    .element(page.getByTestId("fmt-date-fallback"))
    .toHaveText("Not recorded");

  const hookButton = page.getByRole("button", { name: /Balance \$1,234\.50/ });
  await expect.element(hookButton).toBeVisible();
});

test("formatters demo updates JSX and useFormatter outputs when switching locale", async () => {
  await renderWithRouter({
    transport: createRouterTransport(() => {}),
    initialLocation: "/formatters",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "formatters",
        component: Route.options.component,
      }),
    ],
  });

  await expect
    .element(page.getByTestId("fmt-decimal"))
    .toHaveText("1,234,567.89");

  await page.getByRole("combobox", { name: "Locale" }).click();
  await page.getByRole("option", { name: "de-DE" }).click();

  await expect
    .element(page.getByTestId("fmt-decimal"))
    .toHaveText("1.234.567,89");
  await expect
    .element(page.getByTestId("hook-number-range"))
    .toHaveText(new Intl.NumberFormat("de-DE").formatRange(1000, 2500.5));
  await expect
    .element(
      page.getByRole("button", {
        name: /1\.234,50/,
      }),
    )
    .toBeVisible();
});
