import { type ComponentProps, type ReactNode } from "react";
import { useSelector } from "@tanstack/react-form";
import {
  RadioGroup as UIRadioGroup,
  RadioGroupItem as UIRadioGroupItem,
} from "@/components/ui/radio-group";
import { FieldLabel } from "@/components/ui/field";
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

export function RadioGroup({
  children,
  ...props
}: Omit<
  ComponentProps<typeof UIRadioGroup>,
  | "name"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onBlur"
  | "aria-invalid"
  | "controller"
  | "children"
> & { children: ReactNode }) {
  const field = useFieldContext<ItemValue | null | undefined>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const value = field.state.value;

  return (
    <UIRadioGroup
      {...props}
      name={field.name}
      value={value == null ? null : encodeValue(value)}
      onValueChange={(next) => {
        if (next !== null) {
          field.handleChange(decodeValue(next));
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          field.handleBlur();
        }
      }}
      aria-invalid={isInvalid}
      data-invalid={isInvalid}
    >
      {children}
    </UIRadioGroup>
  );
}

export function RadioGroupItem({
  value,
  ...props
}: Omit<
  ComponentProps<typeof UIRadioGroupItem>,
  "id" | "value" | "aria-invalid" | "children"
> & { value: ItemValue }) {
  const field = useFieldContext<ItemValue | null | undefined>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const key = encodeValue(value);

  return (
    <UIRadioGroupItem
      {...props}
      id={htmlInputId(field.form.formId, field.name, key)}
      value={key}
      aria-invalid={isInvalid}
    />
  );
}

export function RadioGroupLabel({
  value,
  ...props
}: Omit<ComponentProps<typeof FieldLabel>, "id" | "htmlFor"> & {
  value: ItemValue;
}) {
  const field = useFieldContext<ItemValue | null | undefined>();
  const inputId = htmlInputId(
    field.form.formId,
    field.name,
    encodeValue(value),
  );

  return <FieldLabel {...props} id={`${inputId}-label`} htmlFor={inputId} />;
}
