import { createFormHook } from "@tanstack/react-form";
import { fieldContext, formContext } from "@/components/tampin/ui/context";
import { lazy } from "react";

const Input = lazy(() =>
  import("@/components/tampin/ui/input").then((mod) => ({
    default: mod.Input,
  })),
);

const SubmitButton = lazy(() =>
  import("@/components/tampin/ui/button").then((mod) => ({
    default: mod.SubmitButton,
  })),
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
    Input,
  },
  formComponents: {
    SubmitButton,
  },
});
