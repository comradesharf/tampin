import type * as React from "react";
import { useSelector } from "@tanstack/react-form";
import { Switch as UISwitch } from "@/components/ui/switch";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";

export function Switch(
  props: Omit<
    React.ComponentProps<typeof UISwitch>,
    | "id"
    | "name"
    | "checked"
    | "defaultChecked"
    | "onCheckedChange"
    | "onBlur"
    | "aria-invalid"
  >,
) {
  const field = useFieldContext<boolean>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UISwitch
      {...props}
      id={htmlInputId(field.form.formId, field.name)}
      name={field.name}
      checked={field.state.value ?? false}
      onCheckedChange={(checked) => field.handleChange(checked)}
      onBlur={field.handleBlur}
      aria-invalid={isInvalid}
    />
  );
}
