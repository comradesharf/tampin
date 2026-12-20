import { createFormHookContexts } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

export function htmlInputId(formId: string, fieldName: string) {
  return `form-${formId}-input-${fieldName}`;
}

export function isPending(state: {
  isSubmitting: boolean;
  isValidating: boolean;
}) {
  return state.isSubmitting || state.isValidating;
}
