import { createFormHook } from "@tanstack/react-form";
import {
  fieldContext,
  formContext,
  useFormContext,
} from "@/components/tampin/ui/context";
import { lazy } from "react";
import { isValidationIssue } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";
import { useLingui } from "@lingui/react/macro";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FieldError } from "@/components/ui/field";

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

function clientIssues(value: unknown): { message: string }[] {
  if (!value || typeof value !== "object") {
    return [];
  }
  if ("message" in value && typeof value.message === "string") {
    return [{ message: value.message }];
  }
  return Object.values(value).flatMap(clientIssues);
}

function serverFieldIssues(meta: unknown) {
  if (!meta || typeof meta !== "object" || !("errorMap" in meta)) {
    return [];
  }
  const errors = meta.errorMap;
  return errors && typeof errors === "object" && "onServer" in errors
    ? serverIssues(errors.onServer)
    : [];
}

function serverIssues(value: unknown) {
  return Array.isArray(value) ? value.filter(isValidationIssue) : [];
}

export function FormErrors({
  includeChangeErrors = false,
  className,
}: {
  includeChangeErrors?: boolean;
  className?: string;
}) {
  const { i18n } = useLingui();
  const form = useFormContext();
  return (
    <form.Subscribe
      selector={(state) => [
        ...(includeChangeErrors ? clientIssues(state.errorMap.onChange) : []),
        ...clientIssues(state.errorMap.onSubmit),
        ...serverIssues(state.errorMap.onServer),
        ...Object.values(state.fieldMeta).flatMap(serverFieldIssues),
      ]}
    >
      {(issues) =>
        issues.length ? (
          <div className={className}>
            <Alert variant="destructive">
              <AlertDescription>
                <FieldError
                  role="presentation"
                  errors={issues.map((issue) => ({
                    message: i18n._(issue.message),
                  }))}
                />
              </AlertDescription>
            </Alert>
          </div>
        ) : null
      }
    </form.Subscribe>
  );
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
  },
  formComponents: {
    SubmitButton,
    FormErrors,
  },
});
