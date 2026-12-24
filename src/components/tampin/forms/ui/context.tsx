import { createFormHookContexts } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

export function htmlInputId(formId: string, fieldName: string, value?: string) {
  return `form-${formId}-input-${fieldName}${value ? `-value-${value}` : ""}`;
}

export function isPending(state: {
  isSubmitting: boolean;
  isValidating: boolean;
}) {
  return state.isSubmitting || state.isValidating;
}
