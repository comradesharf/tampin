import { type ComponentProps, type ReactNode } from "react";
import { useSelector } from "@tanstack/react-form";
import {
  ToggleGroup as UIToggleGroup,
  ToggleGroupItem as UIToggleGroupItem,
} from "@/components/ui/toggle-group";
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

export function ToggleGroup({
  multiple,
  children,
  ...props
}: Omit<
  ComponentProps<typeof UIToggleGroup>,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onBlur"
  | "aria-invalid"
  | "controller"
  | "children"
> & { children: ReactNode }) {
  const field = useFieldContext<ItemValue | ItemValue[] | null | undefined>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const value = field.state.value;
  const encodedValue = Array.isArray(value)
    ? value.map(encodeValue)
    : value == null
      ? []
      : [encodeValue(value)];

  return (
    <UIToggleGroup
      {...props}
      multiple={multiple}
      value={encodedValue}
      onValueChange={(values) => {
        if (multiple) {
          field.handleChange(values.map(decodeValue));
        } else {
          field.handleChange(values.length ? decodeValue(values[0]) : null);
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
    </UIToggleGroup>
  );
}

export function ToggleGroupItem({
  value,
  ...props
}: Omit<
  ComponentProps<typeof UIToggleGroupItem>,
  | "id"
  | "value"
  | "pressed"
  | "defaultPressed"
  | "onPressedChange"
  | "onBlur"
  | "aria-invalid"
  | "controller"
> & { value: ItemValue }) {
  const field = useFieldContext<ItemValue | ItemValue[] | null | undefined>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const key = encodeValue(value);

  return (
    <UIToggleGroupItem
      {...props}
      id={htmlInputId(field.form.formId, field.name, key)}
      value={key}
      aria-invalid={isInvalid}
    />
  );
}
