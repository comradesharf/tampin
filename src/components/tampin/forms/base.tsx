import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "@/components/tampin/ui/context";
import { lazy } from "react";

type LazyComponent = Awaited<ReturnType<Parameters<typeof lazy>[0]>>["default"];

function lazyComponents<T extends Record<string, LazyComponent>>(
  load: () => Promise<T>,
) {
  return <K extends keyof T>(name: K) =>
    lazy(async () => ({ default: (await load())[name] }));
}

const lazySelect = lazyComponents(
  () => import("@/components/tampin/ui/select"),
);

const lazyCheckbox = lazyComponents(
  () => import("@/components/tampin/ui/checkbox"),
);

const lazyCheckboxGroup = lazyComponents(
  () => import("@/components/tampin/ui/checkbox-group"),
);

const lazyRadioGroup = lazyComponents(
  () => import("@/components/tampin/ui/radio-group"),
);

const lazySwitch = lazyComponents(
  () => import("@/components/tampin/ui/switch"),
);

const lazyToggle = lazyComponents(
  () => import("@/components/tampin/ui/toggle"),
);

const lazyToggleGroup = lazyComponents(
  () => import("@/components/tampin/ui/toggle-group"),
);

const lazyField = lazyComponents(() => import("@/components/tampin/ui/field"));
const lazyForm = lazyComponents(() => import("@/components/tampin/ui/form"));
const lazyInputGroup = lazyComponents(
  () => import("@/components/tampin/ui/input-group"),
);
const lazyInput = lazyComponents(() => import("@/components/tampin/ui/input"));
const lazyNumberInput = lazyComponents(
  () => import("@/components/tampin/ui/number-input"),
);
const lazyTextarea = lazyComponents(
  () => import("@/components/tampin/ui/textarea"),
);

export const {
  extendForm,
  useAppForm,
  useTypedAppFormContext,
  withFieldGroup,
  withForm,
} = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    Checkbox: lazyCheckbox("Checkbox"),
    CheckboxGroup: lazyCheckboxGroup("CheckboxGroup"),
    CheckboxGroupItem: lazyCheckboxGroup("CheckboxGroupItem"),
    CheckboxGroupLabel: lazyCheckboxGroup("CheckboxGroupLabel"),
    RadioGroup: lazyRadioGroup("RadioGroup"),
    RadioGroupItem: lazyRadioGroup("RadioGroupItem"),
    RadioGroupLabel: lazyRadioGroup("RadioGroupLabel"),
    Switch: lazySwitch("Switch"),
    Toggle: lazyToggle("Toggle"),
    ToggleGroup: lazyToggleGroup("ToggleGroup"),
    ToggleGroupItem: lazyToggleGroup("ToggleGroupItem"),
    Select: lazySelect("Select"),
    SelectContent: lazySelect("SelectContent"),
    SelectGroup: lazySelect("SelectGroup"),
    SelectItem: lazySelect("SelectItem"),
    SelectLabel: lazySelect("SelectLabel"),
    SelectSeparator: lazySelect("SelectSeparator"),
    SelectTrigger: lazySelect("SelectTrigger"),
    SelectValue: lazySelect("SelectValue"),
    Input: lazyInput("Input"),
    NumberInput: lazyNumberInput("NumberInput"),
    Field: lazyField("Field"),
    FieldLabel: lazyField("FieldLabel"),
    FieldDescription: lazyField("FieldDescription"),
    FieldError: lazyField("FieldError"),
    FieldContent: lazyField("FieldContent"),
    FieldTitle: lazyField("FieldTitle"),
    InputGroup: lazyInputGroup("InputGroup"),
    InputGroupAddon: lazyInputGroup("InputGroupAddon"),
    InputGroupButton: lazyInputGroup("InputGroupButton"),
    InputGroupText: lazyInputGroup("InputGroupText"),
    InputGroupInput: lazyInputGroup("InputGroupInput"),
    InputGroupNumberInput: lazyNumberInput("InputGroupNumberInput"),
    InputGroupTextarea: lazyInputGroup("InputGroupTextarea"),
    Textarea: lazyTextarea("Textarea"),
  },
  formComponents: {
    Form: lazyForm("Form"),
    SubmitButton: lazyForm("SubmitButton"),
    ResetButton: lazyForm("ResetButton"),
    FormErrors: lazyField("FormErrors"),
    FieldGroup: lazyField("FieldGroup"),
    FieldLegend: lazyField("FieldLegend"),
    FieldSeparator: lazyField("FieldSeparator"),
    FieldSet: lazyField("FieldSet"),
  },
});
