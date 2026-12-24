import { useSelector } from "@tanstack/react-form";
import {
  InputGroupNumberInput as UIInputGroupNumberInput,
  NumberInput as UINumberInput,
  type NumberInputProps as UINumberInputProps,
} from "@/components/tampin/ui/number-input";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";

export type NumberInputProps = Omit<
  UINumberInputProps,
  | "id"
  | "name"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onBlur"
  | "aria-invalid"
  | "grouped"
>;

function useNumberFieldProps() {
  const field = useFieldContext<number | bigint | undefined>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const value = useSelector(field.store, (state) => state.value);

  return {
    id: htmlInputId(field.form.formId, field.name),
    name: field.name,
    value,
    onValueChange: (next: number | bigint | undefined) =>
      field.handleChange(next),
    onBlur: field.handleBlur,
    "aria-invalid": isInvalid,
  };
}

export function NumberInput(props: NumberInputProps) {
  const fieldProps = useNumberFieldProps();
  return (
    <UINumberInput {...({ ...props, ...fieldProps } as UINumberInputProps)} />
  );
}

export function InputGroupNumberInput(props: NumberInputProps) {
  const fieldProps = useNumberFieldProps();
  return (
    <UIInputGroupNumberInput
      {...({ ...props, ...fieldProps } as Omit<UINumberInputProps, "grouped">)}
    />
  );
}
