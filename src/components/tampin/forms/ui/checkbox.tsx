import type * as React from "react";
import { useSelector } from "@tanstack/react-form";
import { Checkbox as UICheckbox } from "@/components/ui/checkbox";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";

export function Checkbox(
  props: Omit<
    React.ComponentProps<typeof UICheckbox>,
    | "id"
    | "name"
    | "checked"
    | "defaultChecked"
    | "onCheckedChange"
    | "onBlur"
    | "aria-invalid"
    | "indeterminate"
  >,
) {
  const field = useFieldContext<boolean>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UICheckbox
      {...props}
      id={htmlInputId(field.form.formId, field.name)}
      name={field.name}
      checked={field.state.value ?? false}
      onCheckedChange={(checked) => field.handleChange(checked === true)}
      onBlur={field.handleBlur}
      aria-invalid={isInvalid}
    />
  );
}
