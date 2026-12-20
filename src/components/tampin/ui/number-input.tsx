import { useState } from "react";
import { htmlInputId, useFieldContext } from "@/components/tampin/ui/context";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { cn } from "cn";
import { useLingui } from "@lingui/react/macro";
import { useSelector } from "@tanstack/react-form";
import {
  NumberInput as Root,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";

const stepButtonClass =
  "grid place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:inset-ring-2 focus-visible:inset-ring-ring data-disabled:pointer-events-none data-disabled:opacity-40";

type NumberInputProps = Pick<
  React.ComponentProps<typeof Root>,
  | "min"
  | "max"
  | "step"
  | "smallStep"
  | "largeStep"
  | "wheel"
  | "disabled"
  | "readOnly"
  | "required"
> & {
  formatOptions?: Intl.NumberFormatOptions;
  placeholder?: string;
  className?: string;
} & Omit<React.AriaAttributes, "aria-invalid">;

export function NumberInput(props: NumberInputProps) {
  return <NumberInputField {...props} grouped={false} />;
}

export function InputGroupNumberInput(props: NumberInputProps) {
  return <NumberInputField {...props} grouped />;
}

function NumberInputField({
  grouped,
  formatOptions,
  placeholder,
  className,
  min,
  max,
  step,
  smallStep,
  largeStep,
  wheel,
  disabled,
  readOnly,
  required,
  ...control
}: NumberInputProps & { grouped: boolean }) {
  const [focused, setFocused] = useState(false);
  const field = useFieldContext<number | undefined>();
  const { i18n, t } = useLingui();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );

  return (
    <Root
      className={grouped ? "min-w-0 flex-1" : undefined}
      name={field.name}
      value={field.state.value ?? null}
      onValueChange={(value) => field.handleChange(value ?? undefined)}
      locale={i18n.locale}
      format={
        focused && formatOptions?.style === "currency"
          ? { useGrouping: false, maximumFractionDigits: 20 }
          : formatOptions
      }
      min={min}
      max={max}
      step={step}
      smallStep={smallStep}
      largeStep={largeStep}
      wheel={wheel}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
    >
      <NumberInputGroup className="relative">
        <NumberInputControl
          {...control}
          render={
            grouped ? <input data-slot="input-group-control" /> : undefined
          }
          id={htmlInputId(field.form.formId, field.name)}
          placeholder={placeholder}
          className={cn(
            "h-8 w-full min-w-0 rounded-2xl border border-transparent bg-input/50 py-1 pr-9 pl-2.5 text-base tabular-nums transition-[color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
            grouped &&
              "rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
            className,
          )}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            field.handleBlur();
          }}
          aria-invalid={isInvalid}
        />
        <div className="absolute inset-y-0.5 right-1 grid w-6 grid-rows-2 overflow-hidden rounded-r-full">
          <NumberInputIncrement
            aria-label={t`Increase`}
            className={stepButtonClass}
          >
            <ChevronUpIcon aria-hidden="true" className="size-3.5" />
          </NumberInputIncrement>
          <NumberInputDecrement
            aria-label={t`Decrease`}
            className={stepButtonClass}
          >
            <ChevronDownIcon aria-hidden="true" className="size-3.5" />
          </NumberInputDecrement>
        </div>
      </NumberInputGroup>
    </Root>
  );
}
