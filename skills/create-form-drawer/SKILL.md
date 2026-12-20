---
name: create-form-drawer
description: Create Tampin drawer forms backed by ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin drawer form

Fetch the matching example without installing it. Use `add` instead of `view` to install the block and its dependencies.

```sh
npx shadcn@latest view comradesharf/tampin/update-user-drawer
```

## Form options

Use `src/blocks/form-drawer.tsx` and `src/hooks/use-suspense-update-user-form-options.ts` as examples. Return `createMutationFormOptions(...)` from the hook. The component imports `useAppForm` from `@/components/tampin/forms/drawer` and owns the form instance.

1. Reuse the same options hook across page, drawer and drawer variants. Type defaults as `MessageInitShape<typeof RequestSchema>`. Supply create defaults directly. For edits, accept the typed get request and map the response in `useSuspenseQuery`’s `select`. Preserve IDs and restore inherited protobuf defaults lost during SSR with `??` (e.g. `role ?? Role.UNSPECIFIED`, `age ?? 0`, `acceptTermsCondition ?? false`).
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit", "onChange"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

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

Nest `form.Dialog` and `form.DialogContent` inside `form.AppForm`. The content renders the native form. Include a title and description in `form.DialogHeader`, then `form.FormErrors` and `form.FieldSet`. Place `form.DialogClose` and `form.SubmitButton` in `form.DialogFooter`.

Bind `form.AppField` to request paths such as `user.firstName`. Inside `field.Field`, pair `field.FieldLabel` and `field.FieldError` with the matching control. Use `field.NumberInput` for numbers, `field.Select` with typed enum values and localized labels, and `field.Checkbox` for booleans.

## Form options

Use `src/blocks/form-drawer.tsx` and `src/hooks/use-suspense-update-user-form-options.ts` as examples. Return `createMutationFormOptions(...)` from the hook. The component imports `useAppForm` from `@/components/tampin/forms/drawer` and owns the form instance.

1. Reuse the same options hook across page, dialog and drawer variants. Type defaults as `MessageInitShape<typeof RequestSchema>`. Supply create defaults directly. For edits, accept the typed get request and map the response in `useSuspenseQuery`’s `select`. Preserve IDs and restore inherited protobuf defaults lost during SSR with `??` (e.g. `role ?? Role.UNSPECIFIED`, `age ?? 0`, `acceptTermsCondition ?? false`).
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit", "onChange"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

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

Nest `<form.Drawer swipeDirection="right">` and `form.DrawerContent` inside `form.AppForm`. The content renders the native form. Keep `form.DrawerHeader` with its title and description and `form.DrawerFooter` outside a scrollable body (`min-h-0 flex-1 overflow-y-auto`). In the body, put `form.FormErrors` above `form.FieldSet`. Use `form.DrawerClose` with `render={<Button variant="outline" />}` and `form.SubmitButton` in the footer.

Bind `form.AppField` to request paths such as `user.firstName`. Inside `field.Field`, pair `field.FieldLabel` and `field.FieldError` with the matching control. Use `field.NumberInput` for numbers, `field.Select` with typed enum values and localized labels, and `field.Checkbox` for booleans.
