# Tampin

Tampin is a [shadcn registry](registry.json) for React and TanStack Form. Start
with a text field and submit button, or add Protobuf validation, ConnectRPC
error handling, and a confirmation dialog.

## Install in your app

Run these commands from your React TypeScript app. If you already have a
`components.json`, skip the initialization step.

```sh
npx shadcn@latest init
npx shadcn@latest add comradesharf/tampin/form-base
```

The CLI reads the [GitHub registry](https://ui.shadcn.com/docs/registry/github)
directly and copies the source into your project. You can edit the files
after installation. No custom registry entry is needed in `components.json`.

Replace `form-base` in the command with the item you want. The CLI resolves
the listed registry dependencies automatically.

| Item                                                              | What you get                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [form-base](src/components/tampin/forms/base.tsx)                 | `useAppForm`, a text input, a submit button with a pending state, and localized form errors.                  |
| [form-mutation](src/components/tampin/forms/mutation.ts)          | `createMutationFormOptions` to validate Protobuf messages and map ConnectRPC errors to form and field errors. |
| [form-alert-dialog](src/components/tampin/forms/alert-dialog.tsx) | Extends `form-base` with a dialog that blocks dismissal and TanStack Router navigation during submission.     |
| [toggle-dialog](src/blocks/toggle-dialog.tsx)                     | A user verification example with generated Protobuf types. Includes `form-alert-dialog` and `form-mutation`.  |

## Use the base form

Configure Lingui macro compilation and wrap your app in an `I18nProvider`
with an active locale. See [the build configuration](rsbuild.config.ts) and
[provider setup](src/router.tsx) for examples. The import below assumes
`@/components` is your shadcn components alias.

```tsx
import { Suspense } from "react";
import { useAppForm } from "@/components/tampin/forms/base";

export function NameForm({ save }: { save: (name: string) => Promise<void> }) {
  const form = useAppForm({
    defaultValues: { name: "" },
    onSubmit: ({ value }) => save(value.name),
  });

  return (
    <Suspense fallback={<p>Loading form…</p>}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppForm>
          <form.AppField name="name">
            {(field) => <field.Input aria-label="Name" required />}
          </form.AppField>
          <form.FormErrors />
          <form.SubmitButton>Save</form.SubmitButton>
        </form.AppForm>
      </form>
    </Suspense>
  );
}
```

## Use the example dialog

```sh
npx shadcn@latest add comradesharf/tampin/toggle-dialog
```

Render `ToggleDialog` as a [TanStack Router route](src/routes/alert-dialog.route.tsx).
It opens on mount and navigates to the parent route when closed. This repo
uses the `ui-sdk-rhea` style in [components.json](components.json). If your
alert dialog uses different primitives, check that it supports
`onOpenChangeComplete` and cancellation via `eventDetails.cancel()`.

The block expects Lingui, a TanStack Query client, and a Connect Query
transport. It includes the sample service definitions. Supply your own
transport or adapt [the in-memory implementation](src/mock-transport.ts)
and [router setup](src/router.tsx). Neither file is installed with the block.

## Run the demo locally

From a checkout of this repo, use pnpm and Bun (version 1.4.5 in
[package.json](package.json)).

```sh
pnpm install
pnpm dev
```

Open [localhost:3000/alert-dialog](http://localhost:3000/alert-dialog) to
toggle the sample user's verification status. The home route is empty.
The demo stores changes in memory and needs no backend.

## Maintain the registry

Update [registry.json](registry.json) when adding files or changing item
dependencies. Build the registry locally to check the manifest and inspect
the generated JSON in `public/r/`.

```sh
pnpm exec shadcn build
```

After changing UI messages, run `pnpm run i18n:extract` and commit the
updated PO catalogs. After changing Protobuf definitions, run
`pnpm run generate-proto` with Docker running.

## Browser tests

Rstest runs tests in headless Chromium through Playwright. Install Chromium
once, then run the full suite or pass a test file to run it alone.

```sh
pnpm exec playwright install --only-shell chromium
pnpm test
pnpm test src/routes/-form-dialog.test.tsx
```

Keep route tests beside their routes with a leading `-` so TanStack Router
ignores them during route generation. Build routes inside the callback to
give each render a fresh tree and memory history.

```tsx
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";
import { createRoute } from "@tanstack/react-router";
import { loadUser } from "@/loader/loadUser";
import { createMockTransport, sampleLookupId } from "@/mock-transport";
import { renderWithRouter } from "@/test/router-utils";

test("loads the requested user", async () => {
  const transport = createMockTransport();
  await renderWithRouter({
    transport,
    initialLocation: `/users/${sampleLookupId}`,
    routes: (root) => {
      const user = createRoute({
        getParentRoute: () => root,
        path: "users/$id",
        async loader({ context, params }) {
          await loadUser({ context, params });
          return params.id;
        },
        component: () => <h1>{user.useLoaderData()}</h1>,
      });
      return [user];
    },
  });
  await expect.element(page.getByRole("heading")).toHaveText(sampleLookupId);
});
```

Pass a custom Connect `createRouterTransport` as `transport` to control RPC
responses. Loaders receive the same `context.finalTransport` and
`context.queryClient` as the React providers. The helper returns the render
result, router, transport and query client. For dialogs that navigate up on
close, `renderOverlay` supplies a Home route at `/`. The shared setup loads
application styles and cleans up React after each test.
