import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "@/components/tampin/ui/context";
import { lazy } from "react";

const Input = lazy(() =>
  import("@/components/tampin/ui/input").then((mod) => ({
    default: mod.Input,
  })),
);

const NumberInput = lazy(() =>
  import("@/components/tampin/ui/number-input").then((mod) => ({
    default: mod.NumberInput,
  })),
);

const SubmitButton = lazy(() =>
  import("@/components/tampin/ui/button").then((mod) => ({
    default: mod.SubmitButton,
  })),
);

function lazyField<
  K extends keyof typeof import("@/components/tampin/ui/field"),
>(name: K) {
  return lazy(async () => {
    const mod = await import("@/components/tampin/ui/field");
    return { default: mod[name] };
  });
}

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
    Input,
    NumberInput,
    Field: lazyField("Field"),
    FieldLabel: lazyField("FieldLabel"),
    FieldDescription: lazyField("FieldDescription"),
    FieldError: lazyField("FieldError"),
    FieldContent: lazyField("FieldContent"),
    FieldTitle: lazyField("FieldTitle"),
  },
  formComponents: {
    SubmitButton,
    FormErrors: lazyField("FormErrors"),
    FieldGroup: lazyField("FieldGroup"),
    FieldLegend: lazyField("FieldLegend"),
    FieldSeparator: lazyField("FieldSeparator"),
    FieldSet: lazyField("FieldSet"),
  },
});
