---
name: add-toggle-dialog
description: Add a confirmation dialog for changing a record’s boolean state, such as enabling or disabling a feature, publishing or unpublishing an item, or verifying a user. Use for confirmed state changes, including Tampin toggle-dialog integrations. Skip for ordinary modal visibility controls.
---

# Add a toggle dialog

Find a nearby confirmation dialog and the read and update operations for the
target record. Reuse the project's dialog, form, localization and data layer.
Identify how the caller supplies the record ID and how the dialog should exit.

## Keep the prompt and write in sync

1. Load the current record. Treat a missing record or unknown flag as unavailable
   until resolved. A known `false` is a valid starting state.
2. Derive the proposed value once from the confirmed record. Use that same value
   for the title, consequence, action label and submitted change. For example,
   for a disabled rule, show “Enable rule?”, explain when it will run and use
   “Enable” as the action.
3. If the record or flag changes while the prompt is open, refresh the prompt
   before accepting confirmation. Avoid showing one action while submitting
   the inverse of a newer value.
4. Validate the ID and request before writing. For a partial update, send only
   the identity, explicit target flag and any required mask or version. Check
   that setting the flag to `false` survives serialization. For a toggle-only
   endpoint, avoid automatic retries that could reverse a successful change.

## Handle the dialog lifecycle

- Give the dialog an accessible title and description. Use a single submit path
  for keyboard and pointer activation. Cancel must dismiss without writing.
- Keep the dialog open during validation and submission. Prevent duplicate
  submissions and guard dismissal or route changes that would interrupt the
  operation. Check whether the UI library closes action buttons by default.
- On failure, show a localized error inside the dialog and allow retry. Keep
  the original state until the server confirms a change.
- On success, update the matching record from the response or refetch it.
  Refresh affected lists as needed. Follow the host's success behavior. If
  staying open, reset form defaults from the saved record so the next action
  and payload both reverse direction. If closing, restore focus to the caller.

## When using Tampin

For a React app configured for shadcn, install missing building blocks with
the project's package runner. For example, to use the app's own service types,
run `npx shadcn@latest add comradesharf/tampin/form-alert-dialog comradesharf/tampin/form-mutation`.
For a worked example with sample Protobuf types, use
`npx shadcn@latest add comradesharf/tampin/toggle-dialog` instead.

- Check for an active Lingui provider, Query client, Connect transport and
  TanStack Router. Replace sample IDs, service methods, schemas, validation
  messages and imports with the destination project's equivalents.
- Select the ID and current flag from the detail query as form defaults.
  Pass the update schema, messages, fallback, submit validation and awaited
  mutation to `createMutationFormOptions`. Use `useAppForm` from the alert
  dialog extension. When writing to the Connect Query cache, match the read
  method, input, transport and cardinality and store the full read response.
- Nest `form.AlertDialog` and `form.AlertDialogContent` inside `form.AppForm`.
  Content already renders a form. Include the header with title and description,
  `form.FormErrors`, then a footer with cancel and action controls.
- The wrapper opens on mount and navigates to the parent route after dismissal.
  Mount it on a child route with a valid parent. For an inline dialog, adapt
  the wrapper's open and close handlers to local state. Verify the underlying
  primitives support close cancellation and transition completion.

## Verify behavior

Exercise both directions with a test record or mock service. Check the prompt
and the exact ID and flag sent in a single request. Cancel and invalid input
should produce zero writes. Delay a response to check duplicate clicks, then
simulate failure and retry. After success, verify the opposite action in the
open or reopened dialog and confirm the next submission uses the saved state.
