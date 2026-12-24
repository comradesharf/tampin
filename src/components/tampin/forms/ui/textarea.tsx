import * as React from "react";
import * as UITextArea from "@/components/ui/textarea";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";
import { useSelector } from "@tanstack/react-form";

function Textarea(
  props: Omit<
    React.ComponentProps<typeof UITextArea.Textarea>,
    "id" | "name" | "aria-invalid" | "value" | "onBlur" | "onChange"
  >,
) {
  const field = useFieldContext<string>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  return (
    <UITextArea.Textarea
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

export { Textarea };
