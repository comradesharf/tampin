---
name: create-toggle-dialog
description: Create Tampin confirmation dialogs for changing a boolean value with ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin toggle dialog

Fetch the matching example without installing it. Use `add` instead of `view` to install the example routes, loader, and dependencies. Adapt the installed route paths, parent route, lookup ID, and router context to the target app. The loader expects `queryClient` and `finalTransport` in context; configure Lingui, a Query client, and a Connect Query transport in the app.

```sh
npx shadcn@latest view comradesharf/tampin/toggle-dialog
```

## Form options

Use `src/routes/toggle-dialog.route.tsx` as the block entry point, `src/routes/toggle-dialog.dialog.tsx` for the child overlay, and `src/hooks/use-suspense-toggle-user-verification-form-options.ts` as examples. Return the spread `createMutationFormOptions(...)` result with a `meta` object from the hook. Keep display metadata outside the submitted request. The component imports `useAppForm` from `@/components/tampin/forms/alert-dialog` and owns the form instance.

1. Accept the typed get request. In `useSuspenseQuery`’s `select`, return a `MessageInitShape<typeof UpdateUserRequestSchema>` with the record ID and the target value (`isVerified: !user.isVerified`). Omit unrelated fields for this partial update.
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

## Routed overlay

Use the installed parent route (`src/routes/toggle-dialog.route.tsx`) as the example. Render the overlay in a child route under the parent’s `Outlet`. Link to the child with `mask={{ to: parentPath }}` and `resetScroll={false}` to keep the parent URL and scroll position. For edits, preload the same get input in the child loader using the router’s query client and transport (see Tampin’s `src/loader/loadUser.ts`).

The wrapper blocks dismissal while pending and returns to the parent on close. Bypass the blocker only after submission resolves. A rejected submission leaves the overlay open with errors.

```tsx
const navigate = useNavigate();
const form = useAppForm({
  ...formOptions,
  async onSubmit(values) {
    await formOptions.onSubmit(values);
    await navigate({ to: "..", ignoreBlocker: true, resetScroll: false });
  },
});
```

Nest `form.AlertDialog` and `form.AlertDialogContent` inside `form.AppForm`. Return the current flag as `meta.isVerified` alongside the mutation form options and use `formOptions.meta.isVerified` for the localized title, description, and action label. The request contains the opposite target value. Match both verification directions.

Place `form.FormErrors` below `form.AlertDialogHeader`. The mutation helper promotes server violations for unregistered fields to form errors, which matters when there are no visible inputs. Use `form.AlertDialogCancel` and `form.AlertDialogAction` in `form.AlertDialogFooter`.

The form controls are lazy loaded. Keep a Suspense boundary above the form, using the app’s route pending UI or an explicit `Suspense` fallback.
