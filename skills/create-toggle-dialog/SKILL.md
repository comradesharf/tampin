---
name: create-toggle-dialog
description: Create Tampin confirmation dialogs for changing a boolean value with ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin toggle dialog

Fetch the matching example without installing it. Use `add` instead of `view` to install the block and its dependencies.

```sh
npx shadcn@latest view comradesharf/tampin/toggle-dialog
```

## Form options

Use `src/blocks/toggle-dialog.tsx` and `src/hooks/use-suspense-toggle-user-verification-form-options.ts` as examples. Return `createMutationFormOptions(...)` from the hook. The component imports `useAppForm` from `@/components/tampin/forms/alert-dialog` and owns the form instance.

1. Accept the typed get request. In `useSuspenseQuery`’s `select`, return a `MessageInitShape<typeof UpdateUserRequestSchema>` with the record ID and the target value (`isVerified: !user.isVerified`). Omit unrelated fields for this partial update.
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

## Routed overlay

Mount the block in a child route under the parent’s `Outlet`. Link to the child with `mask={{ to: parentPath }}` and `resetScroll={false}` to keep the parent URL and scroll position. For edits, preload the same get input in the child loader using the router’s query client and transport (see Tampin’s `src/loader/loadUser.ts`).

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

Nest `form.AlertDialog` and `form.AlertDialogContent` inside `form.AppForm`. Use `form.Subscribe` to read the target flag from `state.values`. Match the localized title, description and action label to that value in both directions.

Place `form.FormErrors` below `form.AlertDialogHeader`. The mutation helper promotes server violations for unregistered fields to form errors, which matters when there are no visible inputs. Use `form.AlertDialogCancel` and `form.AlertDialogAction` in `form.AlertDialogFooter`.
