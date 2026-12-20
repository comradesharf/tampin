---
name: create-toggle-dialog
description: Create Tampin confirmation dialogs for changing a boolean value with ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin toggle dialog

Fetch the matching example without installing it. Use `add` instead of `view` to install the block and its dependencies.

```sh
npx shadcn@latest view comradesharf/tampin/toggle-dialog
```

Follow `use-suspense-toggle-user-verification.ts` from the block. Keep data loading, validation, and submission in one reusable hook.

1. Define Lingui `msg` overrides using the generated request messages type and a fallback submission message.
2. In `useSuspenseQuery`’s `select`, type defaults as `MessageInitShape<typeof UpdateUserRequestSchema>`. Preserve the record ID and set the target flag to the inverse of the current value, such as `isVerified: !user.isVerified`.
3. Use `useMutation`. When the update returns the saved resource, check it exists, cancel the exact finite get query using the same input and transport, then cache the rebuilt get response with `create`.
4. Pass `schema`, `messages`, `fallback`, `validators: ["onSubmit"]`, `defaultValues`, and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`. Return `useAppForm(options)` from the alert dialog extension.

Follow the block’s `toggle-dialog.tsx`. Nest `form.AlertDialog` and `form.AlertDialogContent` inside `form.AppForm`. Use `form.Subscribe` to read the target flag from the form values so the localized title, description, and action label match the submitted value in both directions.

Show `form.FormErrors` below `form.AlertDialogHeader`. Place `form.AlertDialogCancel` and `form.AlertDialogAction` in `form.AlertDialogFooter`. For routed dialogs, subscribe to `isSubmitSuccessful` with `useSelector` and navigate back on success. Keep the dialog open on submission errors.
