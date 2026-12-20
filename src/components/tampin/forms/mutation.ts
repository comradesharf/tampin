import type { DescMessage, MessageInitShape } from "@bufbuild/protobuf";
import { createStandardSchemaInit } from "@protovalidate-extensions/protovalidate-lingui";
import {
  rejectWithFormErrors,
  toFormErrors,
  type ViolationOptions,
} from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";

type ValidatorKey =
  "onMount" | "onChange" | "onBlur" | "onSubmit" | "onDynamic";

export function createMutationFormOptions<
  IN extends DescMessage,
  OUT extends DescMessage,
  KEY extends ValidatorKey,
>({
  validators: keys,
  defaultValues,
  mutationFn,
  ...options
}: ViolationOptions<IN> & {
  validators: readonly KEY[];
  defaultValues: MessageInitShape<IN>;
  mutationFn: (value: MessageInitShape<IN>) => Promise<MessageInitShape<OUT>>;
}) {
  const schema = createStandardSchemaInit(options.schema, {
    messages: options.messages,
  });
  const validators: Partial<Record<KEY, typeof schema>> = {};
  for (const key of keys) {
    validators[key] = schema;
  }
  return {
    defaultValues,
    validators,
    async onSubmit({
      value,
      formApi,
    }: {
      value: MessageInitShape<IN>;
      formApi: Parameters<typeof rejectWithFormErrors>[0];
    }) {
      try {
        await mutationFn(value);
      } catch (error) {
        const errors = toFormErrors(error, options);
        // TanStack only distributes server errors to registered fields.
        for (const name of Object.keys(
          errors.fields,
        ) as (keyof typeof errors.fields)[]) {
          const issues = errors.fields[name];
          if (issues && !formApi.getFieldMeta(name)) {
            (errors.form ??= []).push(...issues);
            delete errors.fields[name];
          }
        }
        rejectWithFormErrors(formApi, errors);
      }
    },
  };
}
