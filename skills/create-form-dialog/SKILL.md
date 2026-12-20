---
name: create-form-dialog
description: Create Tampin dialog forms backed by ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin dialog form

Fetch the matching example without installing it. Use `add` instead of `view` to install the block and its dependencies.

```sh
npx shadcn@latest view comradesharf/tampin/update-user-dialog
```

Follow `use-suspense-update-user.ts` from the block. Keep data loading, validation, and submission in one reusable hook.

1. Define Lingui `msg` overrides using the generated request messages type and a fallback submission message.
2. Type defaults as `MessageInitShape<typeof RequestSchema>`. For creates, supply initial values directly. For edits, map the response in `useSuspenseQuery`’s `select`. Preserve IDs and restore protobuf defaults lost during SSR with `??`.
3. Use `useMutation`. When an update returns the saved resource, check it exists, cancel the exact finite get query using the same input and transport, then cache the rebuilt get response with `create`.
4. Pass `schema`, `messages`, `fallback`, `validators: ["onSubmit", "onChange"]`, `defaultValues`, and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`. Return `useAppForm(options)`.

Follow the block’s `form-dialog.tsx`. Show `form.FormErrors` above the fields and bind `form.AppField` names to request paths such as `user.firstName`.

Nest `form.Dialog` and `form.DialogContent` inside `form.AppForm`. Include a title and description in `form.DialogHeader` and place `form.DialogClose` and `form.SubmitButton` in `form.DialogFooter`. For routed dialogs, subscribe to `isSubmitSuccessful` with `useSelector` and navigate back on success. Keep the dialog open on submission errors.
