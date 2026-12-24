import type * as React from "react";
import { useSelector } from "@tanstack/react-form";
import {
  htmlInputId,
  useFieldContext,
} from "@/components/tampin/forms/ui/context";
import * as UISelect from "@/components/ui/select";

function Select<T = string>(
  props: Omit<
    React.ComponentProps<typeof UISelect.Select<T, false>>,
    "name" | "value" | "defaultValue" | "onValueChange" | "multiple"
  >,
) {
  const field = useFieldContext<T>();

  return (
    <UISelect.Select<T, false>
      {...props}
      multiple={false}
      name={field.name}
      value={field.state.value}
      onValueChange={(value) => {
        if (value !== null) {
          field.handleChange(value);
        }
      }}
    />
  );
}

const SelectGroup = UISelect.SelectGroup;

const SelectValue = UISelect.SelectValue;

function SelectTrigger(
  props: Omit<
    React.ComponentProps<typeof UISelect.SelectTrigger>,
    "id" | "onBlur" | "aria-invalid"
  >,
) {
  const field = useFieldContext<unknown>();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <UISelect.SelectTrigger
      {...props}
      id={htmlInputId(field.form.formId, field.name)}
      onBlur={field.handleBlur}
      aria-invalid={isInvalid}
    />
  );
}

const SelectContent = UISelect.SelectContent;

const SelectLabel = UISelect.SelectLabel;

const SelectItem = UISelect.SelectItem;

const SelectSeparator = UISelect.SelectSeparator;

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
