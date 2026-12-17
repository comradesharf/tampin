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
        rejectWithFormErrors(formApi, toFormErrors(error, options));
      }
    },
  };
}
