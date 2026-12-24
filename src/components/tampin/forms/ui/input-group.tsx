import * as React from "react";
import { useSelector } from "@tanstack/react-form";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";
import * as UIInputGroup from "@/components/ui/input-group";

const InputGroup = UIInputGroup.InputGroup;

const InputGroupAddon = UIInputGroup.InputGroupAddon;

const InputGroupButton = UIInputGroup.InputGroupButton;

const InputGroupText = UIInputGroup.InputGroupText;

function InputGroupInput(
  props: Omit<
    React.ComponentProps<typeof UIInputGroup.InputGroupInput>,
    "id" | "name" | "aria-invalid" | "value" | "onBlur" | "onChange"
  >,
) {
  const field = useFieldContext<string>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UIInputGroup.InputGroupInput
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

function InputGroupTextarea(
  props: Omit<
    React.ComponentProps<typeof UIInputGroup.InputGroupTextarea>,
    "id" | "name" | "aria-invalid" | "value" | "onBlur" | "onChange"
  >,
) {
  const field = useFieldContext<string>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UIInputGroup.InputGroupTextarea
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

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
};
