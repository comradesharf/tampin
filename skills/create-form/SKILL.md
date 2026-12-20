---
name: create-form
description: Create Tampin page forms backed by ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin page form

Fetch the matching example without installing it. Use `add` instead of `view` to install the block and its dependencies.

```sh
npx shadcn@latest view comradesharf/tampin/update-user
```

## Form options

Use `src/blocks/form.tsx` and `src/hooks/use-suspense-update-user-form-options.ts` as examples. Return `createMutationFormOptions(...)` from the hook. The component imports `useAppForm` from `@/components/tampin/forms/base` and owns the form instance.

1. Reuse the same options hook across page, dialog and drawer variants. Type defaults as `MessageInitShape<typeof RequestSchema>`. Supply create defaults directly. For edits, accept the typed get request and map the response in `useSuspenseQuery`’s `select`. Preserve IDs and restore inherited protobuf defaults lost during SSR with `??` (e.g. `role ?? Role.UNSPECIFIED`, `age ?? 0`, `acceptTermsCondition ?? false`).
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit", "onChange"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

## Page

For routed edits, follow Tampin’s `src/loader/loadUser.ts`. Await `queryClient.query` with the spread result of `createQueryOptions`, using the same get input and `context.finalTransport`. The example uses `staleTime: "static"`.

Call `useAppForm(formOptions)` and wrap the card in `form.AppForm`. In `CardContent`, place `form.FormErrors` above `form.FieldSet` to show submission errors including violations for unregistered paths. Put `form.ResetButton` and `form.SubmitButton` in `CardFooter`.

Bind `form.AppField` to request paths such as `user.firstName`. Inside `field.Field`, pair `field.FieldLabel` and `field.FieldError` with the matching control. Use `field.NumberInput` for numbers, `field.Select` with typed enum values and localized labels, and `field.Checkbox` for booleans.
