import { Button } from "@/components/ui/button";
import { useFormContext } from "@/components/tampin/ui/context";
import { Spinner } from "@/components/ui/spinner";

export function SubmitButton(
  props: Omit<React.ComponentProps<typeof Button>, "type">,
) {
  const form = useFormContext();

  return (
    <form.Subscribe
      selector={(state) => state.isSubmitting || state.isValidating}
    >
      {(pending) => (
        <Button {...props} type="submit" disabled={pending || props.disabled}>
          {pending && <Spinner />} {props.children as React.ReactNode}
        </Button>
      )}
    </form.Subscribe>
  );
}
