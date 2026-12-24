import * as UIField from "@/components/ui/field";
import {
  htmlInputId,
  isPending,
  useFieldContext,
  useFormContext,
} from "@/components/tampin/forms/ui/context";
import { getFormIssues } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";
import { useLingui } from "@lingui/react/macro";
import * as UIAlert from "@/components/ui/alert";
import { type AnyFormApi, useSelector } from "@tanstack/react-form";

function FieldSet(props: React.ComponentProps<typeof UIField.FieldSet>) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <UIField.FieldSet {...props} disabled={props.disabled || pending} />
      )}
    </form.Subscribe>
  );
}

const FieldLegend = UIField.FieldLegend;

const FieldGroup = UIField.FieldGroup;

function Field(
  props: Omit<React.ComponentProps<typeof UIField.Field>, "data-invalid">,
) {
  const field = useFieldContext();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  return <UIField.Field {...props} data-invalid={isInvalid} />;
}

const FieldContent = UIField.FieldContent;

function FieldLabel(
  props: Omit<
    React.ComponentProps<typeof UIField.FieldLabel>,
    "htmlFor" | "id"
  >,
) {
  const field = useFieldContext();
  const inputId = htmlInputId(field.form.formId, field.name);

  return (
    <UIField.FieldLabel {...props} id={`${inputId}-label`} htmlFor={inputId} />
  );
}

const FieldTitle = UIField.FieldTitle;

const FieldDescription = UIField.FieldDescription;

const FieldSeparator = UIField.FieldSeparator;

function FieldError() {
  const field = useFieldContext();
  const { i18n } = useLingui();
  const [isTouched, isValid, errors] = useSelector(field.store, (state) => [
    state.meta.isTouched,
    state.meta.isValid,
    state.meta.errors,
  ]);
  const isInvalid = isTouched && !isValid;

  if (!isInvalid) {
    return null;
  }

  return (
    <UIField.FieldError
      errors={errors.map((error) => {
        if (typeof error === "string") {
          return { message: error };
        }
        return error?.message ? { message: i18n._(error.message) } : undefined;
      })}
    />
  );
}

function FormErrors({ className }: { className?: string }) {
  const { i18n } = useLingui();
  const form: AnyFormApi = useFormContext();
  const errorMap = useSelector(form.store, (state) => state.errorMap);
  const fieldMeta = useSelector(form.store, (state) => state.fieldMeta);
  // Mounted fields render inline. Keep errors on hidden request fields visible.
  const unbound = Object.fromEntries(
    Object.entries(fieldMeta).filter(
      ([name]) => !form.fieldInfo[name]?.instance,
    ),
  );
  const issues = getFormIssues(
    { errorMap, fieldMeta: unbound },
    { includeClient: true, includeFields: true },
  );

  if (!issues.length) {
    return null;
  }

  return (
    <div className={className}>
      <UIAlert.Alert variant="destructive">
        <UIAlert.AlertDescription>
          <UIField.FieldError
            role="presentation"
            errors={issues.map((issue) => ({ message: i18n._(issue.message) }))}
          />
        </UIAlert.AlertDescription>
      </UIAlert.Alert>
    </div>
  );
}

export {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldTitle,
  FormErrors,
};
