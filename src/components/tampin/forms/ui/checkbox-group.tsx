import { type ComponentProps, type ReactNode } from "react";
import { useSelector } from "@tanstack/react-form";
import { CheckboxGroup as UICheckboxGroup } from "@ui-sdk/react/checkbox";
import { Checkbox as UICheckbox } from "@/components/ui/checkbox";
import { FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";

type ItemValue = string | number;

// The SDK uses string keys. Keep numeric enums distinct from numeric-looking strings.
function encodeValue(value: ItemValue) {
  return typeof value === "number" ? `n:${value}` : `s:${value}`;
}

function decodeValue(key: string) {
  const value = key.slice(2);
  return key.startsWith("n:") ? Number(value) : value;
}

export function CheckboxGroup({
  children,
  ...props
}: Omit<
  ComponentProps<typeof UICheckboxGroup>,
  | "name"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onBlur"
  | "aria-invalid"
  | "controller"
  | "allValues"
  | "render"
  | "children"
> & { children: ReactNode }) {
  const field = useFieldContext<ItemValue[]>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UICheckboxGroup
      {...props}
      render={<FieldGroup data-slot="checkbox-group" />}
      name={field.name}
      value={(field.state.value ?? []).map(encodeValue)}
      onValueChange={(values) => field.handleChange(values.map(decodeValue))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          field.handleBlur();
        }
      }}
      aria-invalid={isInvalid}
      data-invalid={isInvalid}
    >
      {children}
    </UICheckboxGroup>
  );
}

export function CheckboxGroupItem({
  value,
  ...props
}: Omit<
  ComponentProps<typeof UICheckbox>,
  | "id"
  | "name"
  | "value"
  | "checked"
  | "defaultChecked"
  | "onCheckedChange"
  | "onBlur"
  | "aria-invalid"
  | "indeterminate"
  | "parent"
  | "controller"
  | "children"
> & { value: ItemValue }) {
  const field = useFieldContext<ItemValue[]>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const key = encodeValue(value);

  return (
    <UICheckbox
      {...props}
      id={htmlInputId(field.form.formId, field.name, key)}
      value={key}
      aria-invalid={isInvalid}
    />
  );
}

export function CheckboxGroupLabel({
  value,
  ...props
}: Omit<ComponentProps<typeof FieldLabel>, "id" | "htmlFor"> & {
  value: ItemValue;
}) {
  const field = useFieldContext<ItemValue[]>();
  const inputId = htmlInputId(
    field.form.formId,
    field.name,
    encodeValue(value),
  );

  return <FieldLabel {...props} id={`${inputId}-label`} htmlFor={inputId} />;
}
