---
name: create-form
description: Create Tampin page forms backed by ConnectRPC mutations, TanStack Form, and Lingui validation.
---

# Create a Tampin page form

Fetch the matching example without installing it. Use `add` instead of `view` to install the example routes, loader, and dependencies. Adapt the installed route paths, parent route, lookup ID, and router context to the target app. The loader expects `queryClient` and `finalTransport` in context; configure Lingui, a Query client, and a Connect Query transport in the app.

```sh
npx shadcn@latest view comradesharf/tampin/update-user
```

## Form options

Use `src/routes/form.tsx` and `src/hooks/use-suspense-update-user-form-options.ts` as examples. Return the spread `createMutationFormOptions(...)` result with a `meta` object from the hook. Keep display metadata outside the submitted request. The component imports `useAppForm` from `@/components/tampin/forms/base` and owns the form instance.

1. Reuse the same options hook across page, dialog and drawer variants. Type defaults as `MessageInitShape<typeof RequestSchema>`. Supply create defaults directly. For edits, accept the typed get request and map the response in `useSuspenseQuery`’s `select`. Preserve IDs and restore inherited protobuf defaults lost during SSR with `??` (e.g. `role ?? Role.UNSPECIFIED`, `age ?? 0`, `acceptTermsCondition ?? false`).
2. Use Connect Query’s `useMutation`. When the RPC returns a saved resource, check that it exists in `onSuccess`. Build the finite get key with `createConnectQueryKey` using the same method, input and transport. Await `client.cancelQueries({ queryKey, exact: true })` before calling `client.setQueryData(queryKey, create(GetUserResponseSchema, { user }))` so an earlier refetch cannot overwrite the update.
3. Pass the request `schema`, Lingui `msg` overrides typed with the generated request messages type as `messages`, a localized `fallback`, `validators: ["onSubmit", "onChange"]`, `defaultValues` and `mutationFn: mutation.mutateAsync` to `createMutationFormOptions`.

## Page

For routed edits, follow Tampin’s `src/loader/loadUser.ts`. Await `queryClient.query` with the spread result of `createQueryOptions`, using the same get input and `context.finalTransport`. The example uses `staleTime: "static"`.

Call `useAppForm(formOptions)` and nest `form.Form` inside `form.AppForm`, wrapping the card in `form.Form`. This component handles native submission through `submitWithFormErrors`. In `CardContent`, place `form.FormErrors` above `form.FieldSet` to show submission errors including violations for unregistered paths. Put `form.ResetButton` and `form.SubmitButton` in `CardFooter`.

Bind `form.AppField` to request paths such as `user.firstName`. Inside `field.Field`, pair `field.FieldLabel` and `field.FieldError` with the matching control. Use `field.NumberInput` for numeric values (with `formatOptions` for currency), `field.InputGroupNumberInput` for numeric inputs with addons, `field.InputGroupInput` for text with addons, `field.Textarea` for multiline text, and `field.Select` with typed enum values and localized labels. Use `field.Switch` with horizontal `field.FieldLabel`, `<field.Checkbox>` with horizontal `field.FieldContent`, or `field.Toggle` for booleans. For string or numeric arrays, compose `field.CheckboxGroup` with horizontal `field.Field` rows containing `<field.CheckboxGroupItem value={value} />` and `<field.CheckboxGroupLabel value={value}>{label}</field.CheckboxGroupLabel>`, or use `field.ToggleGroup` with `multiple` and `<field.ToggleGroupItem value={value}>{label}</field.ToggleGroupItem>` children. Omit `multiple` on `field.ToggleGroup` for a single scalar value (`null` when deselected unless `deselectable={false}`). For single-choice radios, compose `field.RadioGroup` with `field.RadioGroupItem` and `field.RadioGroupLabel`. Place groups directly inside `form.FieldSet` with `form.FieldLegend` and `field.FieldError` after the group. Preserve `0` and `false` defaults with `??`.

Both numeric controls default to `number`. For `bigint` fields, set `type="bigint"` and supply bigint bounds and steps. In bigint mode, `formatOptions.maximumFractionDigits` sets the stored scale; currency uses its default fraction digits when omitted (for a scale of 2, `12345n` displays as `123.45` before currency formatting). Clearing either numeric control stores `undefined`. Outside TanStack Form, import the standalone `NumberInput` and `InputGroupNumberInput` primitives from `@/components/tampin/ui/number-input` (registry item `comradesharf/tampin/number-input`); the form-bound wrappers live in `src/components/tampin/forms/ui/number-input.tsx`.

The form controls are lazy loaded. Keep a Suspense boundary above the form, using the app’s route pending UI or an explicit `Suspense` fallback.
