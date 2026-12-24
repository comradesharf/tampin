import type * as React from "react";
import { useSelector } from "@tanstack/react-form";
import { Toggle as UIToggle } from "@/components/ui/toggle";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";

export function Toggle(
  props: Omit<
    React.ComponentProps<typeof UIToggle>,
    | "id"
    | "pressed"
    | "defaultPressed"
    | "onPressedChange"
    | "onBlur"
    | "aria-invalid"
    | "controller"
  >,
) {
  const field = useFieldContext<boolean>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UIToggle
      {...props}
      id={htmlInputId(field.form.formId, field.name)}
      pressed={field.state.value ?? false}
      onPressedChange={(pressed) => field.handleChange(pressed)}
      onBlur={field.handleBlur}
      aria-invalid={isInvalid}
    />
  );
}
