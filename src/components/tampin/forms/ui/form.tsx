import { Button } from "@/components/ui/button";
import {
  isPending,
  useFormContext,
} from "@/components/tampin/forms/ui/context";
import { Spinner } from "@/components/ui/spinner";
import { submitWithFormErrors } from "@protovalidate-extensions/protovalidate-lingui/connect/tanstack-form";

export function SubmitButton(
  props: Omit<React.ComponentProps<typeof Button>, "type">,
) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <Button {...props} type="submit" disabled={pending || props.disabled}>
          {pending && <Spinner />} {props.children as React.ReactNode}
        </Button>
      )}
    </form.Subscribe>
  );
}

export function ResetButton(
  props: Omit<React.ComponentProps<typeof Button>, "type" | "onClick">,
) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={isPending}>
      {(pending) => (
        <Button
          {...props}
          type="reset"
          disabled={pending || props.disabled}
          onClick={(event) => {
            event.preventDefault();
            form.reset();
          }}
        >
          {props.children as React.ReactNode}
        </Button>
      )}
    </form.Subscribe>
  );
}

export function Form(props: Omit<React.ComponentProps<"form">, "onSubmit">) {
  const form = useFormContext();
  return (
    <form
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isPending(form.state)) {
          return;
        }
        void submitWithFormErrors(form);
      }}
    />
  );
}
