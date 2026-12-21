import { Suspense } from "react";
import { I18nProvider } from "@lingui/react";
import { createI18n } from "@/locales";
import { TransportProvider } from "@connectrpc/connect-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouterTransport } from "@connectrpc/connect";
import { Role } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { page } from "@rstest/browser";
import { afterEach, expect, test } from "@rstest/core";
import { cleanup, render } from "@testing-library/react";
import { Form } from "./form";
import "@/styles.css";

afterEach(cleanup);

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
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TransportProvider transport={transport}>
        <I18nProvider i18n={createI18n()}>
          <Suspense>
            <Form />
          </Suspense>
        </I18nProvider>
      </TransportProvider>
    </QueryClientProvider>,
  );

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
