import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute, Link } from "@tanstack/react-router";
import { renderWithRouter } from "./router-utils";

test("loads a parameterized route with validated search and navigates home", async () => {
  const { router, queryClient, transport } = await renderWithRouter({
    initialLocation: "/users/123?tab=settings",
    routes: (root) => {
      const user = createRoute({
        getParentRoute: () => root,
        path: "users/$id",
        validateSearch: (search) => ({ tab: String(search.tab).toUpperCase() }),
        loaderDeps: ({ search }) => ({ tab: search.tab }),
        loader: ({ params, context, deps }) => {
          context.queryClient.setQueryData(
            ["transport", params.id],
            context.finalTransport,
          );
          return { id: params.id, tab: deps.tab };
        },
        component: User,
      });
      function User() {
        const { id, tab } = user.useLoaderData();
        return (
          <Link to="/">
            User {id} · {tab}
          </Link>
        );
      }
      return [
        user,
        createRoute({
          getParentRoute: () => root,
          path: "/",
          component: () => <h1>Home</h1>,
        }),
      ];
    },
  });
  const link = page.getByRole("link", { name: "User 123 · SETTINGS" });
  await expect.element(link).toBeVisible();
  expect(queryClient.getQueryData(["transport", "123"])).toBe(transport);
  await link.click();
  await expect
    .element(page.getByRole("heading", { name: "Home" }))
    .toBeVisible();
  expect(router.state.location.pathname).toBe("/");
});

test("renders the route error boundary when loading fails", async () => {
  await renderWithRouter({
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "/",
        loader: async () => {
          throw new Error("User unavailable");
        },
        errorComponent: ({ error }) => (
          <p role="alert">
            {error instanceof Error ? error.message : String(error)}
          </p>
        ),
      }),
    ],
  });
  await expect.element(page.getByRole("alert")).toHaveText("User unavailable");
});

test("isolates routes, history and providers between renders", async () => {
  function renderHome() {
    return renderWithRouter({
      routes: (root) => [
        createRoute({
          getParentRoute: () => root,
          path: "/",
          component: () => <h1>Home</h1>,
        }),
      ],
    });
  }
  const first = await renderHome();
  await expect.element(page.getByRole("heading")).toBeVisible();
  first.queryClient.setQueryData(["user"], "Alex");
  await first.unmount();
  const second = await renderHome();
  await expect.element(page.getByRole("heading")).toBeVisible();
  expect(second.router.routeTree).not.toBe(first.router.routeTree);
  expect(second.router.history).not.toBe(first.router.history);
  expect(second.transport).not.toBe(first.transport);
  expect(second.queryClient.getQueryData(["user"])).toBeUndefined();
});
