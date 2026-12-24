import * as UIInput from "@/components/ui/input";
import * as React from "react";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";
import { useSelector } from "@tanstack/react-form";

export function Input(
  props: Omit<
    React.ComponentProps<typeof UIInput.Input>,
    "id" | "name" | "aria-invalid" | "value" | "onBlur" | "onChange"
  >,
) {
  const field = useFieldContext<string>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UIInput.Input
      {...props}
      id={htmlInputId(field.form.formId, field.name)}
      name={field.name}
      value={field.state.value}
      onBlur={field.handleBlur}
      onChange={(e) => field.handleChange(e.target.value)}
      aria-invalid={isInvalid}
    />
  );
}
