import type { Transport } from "@connectrpc/connect";
import { TransportProvider } from "@connectrpc/connect-query";
import { I18nProvider } from "@lingui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type AnyRoute,
  type RouteComponent,
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { createI18n } from "@/locales";
import { createMockTransport } from "@/mock-transport";

const createRoot = () =>
  createRootRouteWithContext<{
    finalTransport: Transport;
    queryClient: QueryClient;
  }>()();

interface TestProviders {
  transport?: Transport;
  queryClient?: QueryClient;
}

export function renderWithRouter<const T extends AnyRoute[]>({
  routes,
  initialLocation = "/",
  transport = createMockTransport(),
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
}: TestProviders & {
  routes: (root: ReturnType<typeof createRoot>) => T;
  initialLocation?: string;
}) {
  const root = createRoot();
  const router = createRouter({
    routeTree: root.addChildren(routes(root)),
    history: createMemoryHistory({ initialEntries: [initialLocation] }),
    context: { finalTransport: transport, queryClient },
  });
  const result = render(
    <QueryClientProvider client={queryClient}>
      <TransportProvider transport={transport}>
        <I18nProvider i18n={createI18n()}>
          <RouterProvider router={router} />
        </I18nProvider>
      </TransportProvider>
    </QueryClientProvider>,
  );
  return { ...result, router, queryClient, transport };
}

export function renderOverlay(
  component: RouteComponent,
  providers: TestProviders = {},
) {
  return renderWithRouter({
    ...providers,
    initialLocation: "/overlay",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "/",
        component: () => <h1>Home</h1>,
      }),
      createRoute({ getParentRoute: () => root, path: "overlay", component }),
    ],
  });
}
