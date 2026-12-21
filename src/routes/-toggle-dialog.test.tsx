import { I18nProvider } from "@lingui/react";
import { createI18n } from "@/locales";
import {
  createConnectQueryKey,
  TransportProvider,
} from "@connectrpc/connect-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouterTransport } from "@connectrpc/connect";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { createMockTransport, sampleLookupId } from "@/mock-transport";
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
import { ToggleDialog } from "../blocks/toggle-dialog";
import "@/styles.css";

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
  const alert = createRoute({
    getParentRoute: () => root,
    path: "alert-dialog",
    component: ToggleDialog,
  });
  const router = createRouter({
    routeTree: root.addChildren([home, alert]),
    history: createMemoryHistory({ initialEntries: ["/alert-dialog"] }),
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

  return page.getByRole("alertdialog");
}

async function expectReturnedHome(dialog: ReturnType<typeof renderDialog>) {
  await expect
    .element(page.getByRole("heading", { name: "Home" }))
    .toBeVisible();
  await expect.element(dialog).toBeHidden();
}

test("returns home on Cancel", async () => {
  const dialog = renderDialog();
  await expect.element(dialog).toContainText("Verify user?");
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await expect
    .element(page.getByRole("heading", { name: "Home" }))
    .toBeVisible();
  await expect.element(dialog).toBeHidden();
});

for (const { isVerified, action, description } of [
  {
    isVerified: false,
    action: "Verify",
    description: "This will mark the user as verified.",
  },
  {
    isVerified: true,
    action: "Remove verification",
    description: "This will mark the user as unverified.",
  },
]) {
  test(`confirms and submits the requested change for ${action}`, async () => {
    const updates: unknown[] = [];
    const transport = createRouterTransport((router) => {
      router.service(UserService, {
        getUser: ({ id }) => ({ user: { id, isVerified } }),
        updateUser({ user }) {
          updates.push(user);
          return { user };
        },
      });
    });
    const dialog = renderDialog(transport);
    await expect
      .element(dialog)
      .toContainText(isVerified ? "Remove verification?" : "Verify user?");
    await expect.element(dialog).toContainText(description);
    await dialog.getByRole("button", { name: action }).click();

    await expectReturnedHome(dialog);
    expect(updates).toMatchObject([
      { id: sampleLookupId, isVerified: !isVerified },
    ]);
  });
}

test("blocks verification for an invalid lookup ID", async () => {
  let updates = 0;
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: () => ({ user: { id: "invalid" } }),
      updateUser({ user }) {
        updates++;
        return { user };
      },
    });
  });
  const dialog = renderDialog(transport);
  await dialog.getByRole("button", { name: "Verify" }).click();
  await expect
    .element(dialog)
    .toContainText("The user ID must be a valid lookup ID.");
  expect(updates).toBe(0);
});

test("keeps the dialog open after a failed update and retries the same change", async () => {
  const updates: unknown[] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: ({ id }) => ({ user: { id } }),
      updateUser({ user }) {
        updates.push(user);
        if (updates.length === 1) throw new Error("Unavailable");
        return { user };
      },
    });
  });
  const dialog = renderDialog(transport);
  const verify = dialog.getByRole("button", { name: "Verify" });
  await verify.click();
  const error = "Could not update the user. Please try again.";
  await expect.element(dialog).toContainText(error);
  await verify.click();
  await expectReturnedHome(dialog);
  const change = { id: sampleLookupId, isVerified: true };
  expect(updates).toMatchObject([change, change]);
});

test("prevents duplicate submits and dismissal until the update settles", async () => {
  let updates = 0;
  const pending = Promise.withResolvers<void>();
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: ({ id }) => ({ user: { id } }),
      async updateUser({ user }) {
        updates++;
        await pending.promise;
        return { user };
      },
    });
  });
  const dialog = renderDialog(transport);
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  const verify = dialog.getByRole("button", { name: "Verify" });
  try {
    await verify.click();
    await expect.element(verify).toBeDisabled();
    await expect.element(cancel).toBeDisabled();
    document
      .querySelector<HTMLFormElement>('form[role="alertdialog"]')!
      .requestSubmit();
    await page.keyboard.press("Escape");
    await expect.element(dialog).toBeVisible();
  } finally {
    pending.resolve();
  }
  await expectReturnedHome(dialog);
  expect(updates).toBe(1);
});

test("retains the current user when the update response is missing the user", async () => {
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: ({ id }) => ({ user: { id, isVerified: true } }),
      updateUser: () => ({}),
    });
  });
  const dialog = renderDialog(transport);
  await dialog.getByRole("button", { name: "Remove verification" }).click();
  await expect
    .element(dialog)
    .toContainText("Could not update the user. Please try again.");
  await expect.element(dialog).toContainText("Remove verification?");
});

test("an older refetch cannot revert a successful verification", async () => {
  const client = new QueryClient();
  const stale = Promise.withResolvers<void>();
  let reads = 0;
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      async getUser({ id }) {
        if (++reads > 1) await stale.promise;
        return { user: { id, isVerified: false } };
      },
      updateUser: ({ user }) => ({ user }),
    });
  });
  const queryKey = createConnectQueryKey({
    cardinality: "finite",
    schema: UserService.method.getUser,
    input: { id: sampleLookupId },
    transport,
  });
  const dialog = renderDialog(transport, client);
  await expect.element(dialog).toContainText("Verify user?");
  const refetch = client.refetchQueries();
  try {
    await dialog.getByRole("button", { name: "Verify" }).click();
    await expectReturnedHome(dialog);
    expect(client.getQueryData(queryKey)).toMatchObject({
      user: { isVerified: true },
    });
    expect(reads).toBe(2);
    expect(client.isFetching()).toBe(0);
  } finally {
    stale.resolve();
    await refetch;
  }
  expect(client.getQueryData(queryKey)).toMatchObject({
    user: { isVerified: true },
  });
});
