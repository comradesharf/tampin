import {
  addStaticKeyToTransport,
  TransportProvider,
} from "@connectrpc/connect-query";
import { I18nProvider } from "@lingui/react";
import { createI18n } from "@/locales";
import { QueryClient } from "@tanstack/react-query";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { createMockTransport } from "./mock-transport";

export function getRouter() {
  const i18n = createI18n();
  const queryClient = new QueryClient();
  const finalTransport = addStaticKeyToTransport(
    createMockTransport(),
    "mock-user-service",
  );
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    context: { finalTransport, queryClient },
    Wrap: ({ children }) => (
      <TransportProvider transport={finalTransport}>
        <I18nProvider i18n={i18n}>{children}</I18nProvider>
      </TransportProvider>
    ),
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
