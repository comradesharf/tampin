import { useEffect, useMemo, useRef, useState } from "react";
import type { NumberFormatValues, SourceInfo } from "react-number-format";
import { NumericFormat } from "react-number-format";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { cn } from "cn";
import { useLingui } from "@lingui/react/macro";
import { useSelector } from "@tanstack/react-form";
import { definePrimitive } from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { htmlInputId, useFieldContext } from "@/components/tampin/ui/context";

const stepButtonClass =
  "grid place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:inset-ring-2 focus-visible:inset-ring-ring data-disabled:pointer-events-none data-disabled:opacity-40";

type StepModifier = "default" | "small" | "large";

type PrimitiveOptions = {
  value: number | string | null;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  atMin: boolean;
  atMax: boolean;
  onSetValue: (value: unknown) => void;
  onStep: (direction: 1 | -1, modifier: StepModifier) => void;
};

const numberFieldPrimitive = definePrimitive({
  name: "number-field",
  options: {
    value: "value",
    disabled: "boolean",
    readOnly: "boolean",
    required: "boolean",
    atMin: "boolean",
    atMax: "boolean",
    onSetValue: "callback",
    onStep: "callback",
  },
  state: (options: PrimitiveOptions) => ({
    value: options.value,
    disabled: options.disabled,
    readOnly: options.readOnly,
    required: options.required,
    atMin: options.atMin,
    atMax: options.atMax,
  }),
  sync: (options: PrimitiveOptions) => ({
    value: options.value,
    disabled: options.disabled,
    readOnly: options.readOnly,
    required: options.required,
    atMin: options.atMin,
    atMax: options.atMax,
  }),
  api: (context) => ({
    setValue: (next: unknown) => {
      context.options().onSetValue(next);
    },
    increment: () => {
      context.options().onStep(1, "default");
    },
    decrement: () => {
      context.options().onStep(-1, "default");
    },
  }),
  slots: (slot) => ({
    root: slot({}),
    group: slot({}),
    control: slot({
      role: "textbox",
      focus: "native",
      attrs: (state) => ({
        "aria-disabled": state.disabled ? "true" : undefined,
        "aria-readonly": state.readOnly ? "true" : undefined,
        "aria-required": state.required ? "true" : undefined,
      }),
    }),
    increment: slot({
      role: "button",
      focus: {
        none: "Stepper buttons stay out of the tab order; ArrowUp steps from the input.",
      },
      press: ({ api, store }) => {
        const state = store.get();
        if (state.disabled || state.readOnly || state.atMax) return;
        api.increment();
      },
      attrs: (state) => {
        const off = state.disabled || state.readOnly || state.atMax;
        return {
          type: "button",
          tabIndex: "-1",
          disabled: off ? "" : undefined,
          "data-disabled": off ? "" : undefined,
        };
      },
    }),
    decrement: slot({
      role: "button",
      focus: {
        none: "Stepper buttons stay out of the tab order; ArrowDown steps from the input.",
      },
      press: ({ api, store }) => {
        const state = store.get();
        if (state.disabled || state.readOnly || state.atMin) return;
        api.decrement();
      },
      attrs: (state) => {
        const off = state.disabled || state.readOnly || state.atMin;
        return {
          type: "button",
          tabIndex: "-1",
          disabled: off ? "" : undefined,
          "data-disabled": off ? "" : undefined,
        };
      },
    }),
  }),
  agent: {
    actions: ["setValue", "increment", "decrement"],
  },
});

type BaseNumberInputProps = {
  formatOptions?: Intl.NumberFormatOptions;
  placeholder?: string;
  className?: string;
  wheel?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
} & Omit<React.AriaAttributes, "aria-invalid">;

type NumberModeProps = BaseNumberInputProps & {
  type?: "number";
  min?: number;
  max?: number;
  step?: number;
  smallStep?: number;
  largeStep?: number;
};

type BigIntModeProps = BaseNumberInputProps & {
  type: "bigint";
  min?: bigint;
  max?: bigint;
  step?: bigint;
  smallStep?: bigint;
  largeStep?: bigint;
};

export type NumberInputProps = NumberModeProps | BigIntModeProps;

type LocaleFormatMeta = {
  thousandSeparator: string | false;
  decimalSeparator: string;
  thousandsGroupStyle: "thousand" | "lakh";
  prefix: string;
  suffix: string;
  scale: number | undefined;
  formatter: Intl.NumberFormat;
};

function resolveFormatMeta(
  locale: string,
  formatOptions: Intl.NumberFormatOptions | undefined,
  isBigInt: boolean,
): LocaleFormatMeta {
  const formatter = new Intl.NumberFormat(locale, formatOptions);
  const resolved = formatter.resolvedOptions();
  const sampleParts = formatter.formatToParts(1234567.5);
  const groupParts = sampleParts.filter((part) => part.type === "group");
  const integerParts = sampleParts.filter((part) => part.type === "integer");
  const thousandSeparator =
    formatOptions?.useGrouping === false
      ? false
      : (groupParts[0]?.value ?? false);
  const decimalSeparator =
    sampleParts.find((part) => part.type === "decimal")?.value ?? ".";
  const thousandsGroupStyle =
    integerParts.length >= 3 && integerParts[1]?.value.length === 2
      ? "lakh"
      : "thousand";

  const oneParts = formatter.formatToParts(1);
  const firstNumIdx = oneParts.findIndex(
    (part) => part.type === "integer" || part.type === "minusSign",
  );
  let lastNumIdx = -1;
  for (let i = oneParts.length - 1; i >= 0; i -= 1) {
    const type = oneParts[i]?.type;
    if (type === "integer" || type === "fraction") {
      lastNumIdx = i;
      break;
    }
  }
  const prefix =
    firstNumIdx > 0
      ? oneParts
          .slice(0, firstNumIdx)
          .map((part) => part.value)
          .join("")
      : "";
  const suffix =
    lastNumIdx >= 0 && lastNumIdx < oneParts.length - 1
      ? oneParts
          .slice(lastNumIdx + 1)
          .map((part) => part.value)
          .join("")
      : "";

  const scale = isBigInt
    ? formatOptions?.maximumFractionDigits !== undefined
      ? formatOptions.maximumFractionDigits
      : formatOptions?.style === "currency"
        ? (resolved.maximumFractionDigits ?? 0)
        : 0
    : formatOptions?.maximumFractionDigits;

  return {
    thousandSeparator,
    decimalSeparator,
    thousandsGroupStyle,
    prefix,
    suffix,
    scale,
    formatter,
  };
}

function bigintToDecimalString(value: bigint, scale: number): string {
  if (scale <= 0) return value.toString();
  const negative = value < 0n;
  const digits = (negative ? -value : value)
    .toString()
    .padStart(scale + 1, "0");
  const split = digits.length - scale;
  return `${negative ? "-" : ""}${digits.slice(0, split)}.${digits.slice(split)}`;
}

function decimalStringToBigInt(raw: string, scale: number): bigint | undefined {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-" || trimmed === "." || trimmed === "-.") {
    return undefined;
  }
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [intRaw = "", fracRaw = ""] = unsigned.split(".");
  const intPart = intRaw.replace(/\D/g, "") || "0";
  if (scale <= 0) {
    const result = BigInt(intPart);
    return negative && result !== 0n ? -result : result;
  }
  const fracPart = fracRaw
    .replace(/\D/g, "")
    .slice(0, scale)
    .padEnd(scale, "0");
  const result = BigInt(intPart + fracPart);
  return negative && result !== 0n ? -result : result;
}

function clampBigInt(value: bigint, min?: bigint, max?: bigint): bigint {
  let result = value;
  if (min !== undefined && result < min) result = min;
  if (max !== undefined && result > max) result = max;
  return result;
}

function decimalPlaces(value: number): number {
  const text = String(value);
  if (text.includes("e-")) {
    const [base = "", exp = "0"] = text.split("e-");
    const fracLen = base.split(".")[1]?.length ?? 0;
    return fracLen + Number(exp);
  }
  return text.split(".")[1]?.length ?? 0;
}

function clampNumber(value: number, min?: number, max?: number): number {
  let result = value;
  if (min !== undefined && result < min) result = min;
  if (max !== undefined && result > max) result = max;
  return result;
}

function stepNumber(
  current: number | undefined,
  delta: number,
  min?: number,
  max?: number,
): number {
  const base = current ?? (min !== undefined && min > 0 ? min : 0);
  const precision = Math.max(decimalPlaces(base), decimalPlaces(delta));
  const raw = base + delta;
  const rounded =
    precision > 0 ? Number(raw.toFixed(Math.min(precision, 15))) : raw;
  return clampNumber(rounded, min, max);
}

function parseBigIntAgentValue(
  input: unknown,
  scale: number,
): bigint | undefined {
  if (input === null || input === undefined || input === "") return undefined;
  if (typeof input === "bigint") return input;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return undefined;
    if (scale === 0 && Number.isInteger(input)) return BigInt(input);
    return decimalStringToBigInt(String(input), scale);
  }
  if (typeof input === "string") {
    return decimalStringToBigInt(input, scale);
  }
  return undefined;
}

function parseNumberAgentValue(input: unknown): number | undefined {
  if (input === null || input === undefined || input === "") return undefined;
  if (typeof input === "number")
    return Number.isFinite(input) ? input : undefined;
  if (typeof input === "bigint") return Number(input);
  if (typeof input === "string") {
    const parsed = Number(input);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

type DisplayInputProps = React.ComponentProps<"input"> & {
  displayValue?: string;
  onSyncFocus?: () => void;
};

function DisplayInput({
  displayValue,
  onSyncFocus,
  onFocus,
  value,
  ...props
}: DisplayInputProps) {
  return (
    <input
      {...props}
      value={displayValue !== undefined ? displayValue : value}
      onFocus={(event) => {
        onSyncFocus?.();
        onFocus?.(event);
      }}
    />
  );
}

export function NumberInput(props: NumberInputProps) {
  return <NumberInputField {...props} grouped={false} />;
}

export function InputGroupNumberInput(props: NumberInputProps) {
  return <NumberInputField {...props} grouped />;
}

function NumberInputField({
  grouped,
  type = "number",
  formatOptions,
  placeholder,
  className,
  min,
  max,
  step,
  smallStep,
  largeStep,
  wheel = false,
  disabled = false,
  readOnly = false,
  required = false,
  ...control
}: NumberInputProps & { grouped: boolean }) {
  const isBigInt = type === "bigint";
  const field = useFieldContext<number | bigint | undefined>();
  const { i18n, t } = useLingui();
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid,
  );
  const rawFieldValue = useSelector(field.store, (state) => state.value);

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const blurSyncRef = useRef(false);

  const meta = useMemo(
    () => resolveFormatMeta(i18n.locale, formatOptions, isBigInt),
    [i18n.locale, formatOptions, isBigInt],
  );
  const bigIntScale = isBigInt ? (meta.scale ?? 0) : 0;
  const isCurrencyNumber = !isBigInt && formatOptions?.style === "currency";

  const minBig = isBigInt ? (min as bigint | undefined) : undefined;
  const maxBig = isBigInt ? (max as bigint | undefined) : undefined;
  const minNum = !isBigInt ? (min as number | undefined) : undefined;
  const maxNum = !isBigInt ? (max as number | undefined) : undefined;

  const atMin = isBigInt
    ? typeof rawFieldValue === "bigint" &&
      minBig !== undefined &&
      rawFieldValue <= minBig
    : typeof rawFieldValue === "number" &&
      minNum !== undefined &&
      rawFieldValue <= minNum;
  const atMax = isBigInt
    ? typeof rawFieldValue === "bigint" &&
      maxBig !== undefined &&
      rawFieldValue >= maxBig
    : typeof rawFieldValue === "number" &&
      maxNum !== undefined &&
      rawFieldValue >= maxNum;

  const allowNegative = isBigInt
    ? minBig === undefined || minBig < 0n
    : minNum === undefined || minNum < 0;

  const handleSetValue = (next: unknown) => {
    if (isBigInt) {
      const parsed = parseBigIntAgentValue(next, bigIntScale);
      const clamped =
        parsed !== undefined ? clampBigInt(parsed, minBig, maxBig) : undefined;
      field.handleChange(clamped);
      setDraft(
        clamped !== undefined
          ? bigintToDecimalString(clamped, bigIntScale)
          : null,
      );
      return;
    }
    const parsed = parseNumberAgentValue(next);
    const clamped =
      parsed !== undefined ? clampNumber(parsed, minNum, maxNum) : undefined;
    field.handleChange(clamped);
    setDraft(clamped !== undefined ? String(clamped) : null);
  };

  const handleStep = (direction: 1 | -1, modifier: StepModifier) => {
    if (disabled || readOnly) return;
    if (isBigInt) {
      const baseStep =
        modifier === "large"
          ? ((largeStep as bigint | undefined) ??
            ((step as bigint | undefined) ?? 1n) * 10n)
          : modifier === "small"
            ? ((smallStep as bigint | undefined) ?? 1n)
            : ((step as bigint | undefined) ?? 1n);
      const current =
        typeof rawFieldValue === "bigint" ? rawFieldValue : undefined;
      const base =
        current ?? (minBig !== undefined && minBig > 0n ? minBig : 0n);
      const next = clampBigInt(
        base + baseStep * BigInt(direction),
        minBig,
        maxBig,
      );
      field.handleChange(next);
      setDraft(focused ? bigintToDecimalString(next, bigIntScale) : null);
      return;
    }
    const baseStep =
      modifier === "large"
        ? ((largeStep as number | undefined) ??
          ((step as number | undefined) ?? 1) * 10)
        : modifier === "small"
          ? ((smallStep as number | undefined) ??
            ((step as number | undefined) ?? 1) / 10)
          : ((step as number | undefined) ?? 1);
    const current =
      typeof rawFieldValue === "number" ? rawFieldValue : undefined;
    const next = stepNumber(current, baseStep * direction, minNum, maxNum);
    field.handleChange(next);
    setDraft(focused ? String(next) : null);
  };

  useEffect(() => {
    if (!focused && !blurSyncRef.current) {
      setDraft(null);
    }
    blurSyncRef.current = false;
  }, [rawFieldValue, focused]);

  const primitive = usePrimitive(numberFieldPrimitive, {
    value:
      rawFieldValue === undefined
        ? null
        : isBigInt && typeof rawFieldValue === "bigint"
          ? bigintToDecimalString(rawFieldValue, bigIntScale)
          : (rawFieldValue as number),
    disabled,
    readOnly,
    required,
    atMin,
    atMax,
    onSetValue: handleSetValue,
    onStep: handleStep,
  });

  const canonicalString = useMemo(() => {
    if (rawFieldValue === undefined) return "";
    if (isBigInt && typeof rawFieldValue === "bigint") {
      return bigintToDecimalString(rawFieldValue, bigIntScale);
    }
    if (!isBigInt && typeof rawFieldValue === "number") {
      return String(rawFieldValue);
    }
    return "";
  }, [rawFieldValue, isBigInt, bigIntScale]);

  const blurredDisplayValue = useMemo(() => {
    if (rawFieldValue === undefined) return "";
    if (isBigInt && typeof rawFieldValue === "bigint") {
      const dec = bigintToDecimalString(rawFieldValue, bigIntScale);
      return meta.formatter.format(
        dec as unknown as Parameters<Intl.NumberFormat["format"]>[0],
      );
    }
    if (!isBigInt && typeof rawFieldValue === "number") {
      return meta.formatter.format(rawFieldValue);
    }
    return "";
  }, [rawFieldValue, isBigInt, bigIntScale, meta.formatter]);

  const handleNumericValueChange = (
    values: NumberFormatValues,
    sourceInfo: SourceInfo,
  ) => {
    if (sourceInfo.source !== "event") return;
    setDraft(values.value);
    if (isBigInt) {
      const parsed = decimalStringToBigInt(values.value, bigIntScale);
      field.handleChange(parsed);
      return;
    }
    if (
      values.value === "" ||
      values.value === "-" ||
      values.value === "." ||
      values.value === "-."
    ) {
      field.handleChange(undefined);
      return;
    }
    const parsed = Number(values.value);
    if (Number.isFinite(parsed)) {
      field.handleChange(parsed);
    }
  };

  const handleFocus = () => {
    setFocused(true);
    setDraft(canonicalString);
  };

  const handleBlur = () => {
    blurSyncRef.current = true;
    setFocused(false);
    setDraft(null);
    if (isBigInt) {
      if (typeof rawFieldValue === "bigint") {
        const clamped = clampBigInt(rawFieldValue, minBig, maxBig);
        if (clamped !== rawFieldValue) {
          field.handleChange(clamped);
        }
      }
    } else if (typeof rawFieldValue === "number") {
      const clamped = clampNumber(rawFieldValue, minNum, maxNum);
      if (clamped !== rawFieldValue) {
        field.handleChange(clamped);
      }
    }
    field.handleBlur();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const modifier: StepModifier = event.shiftKey
      ? "large"
      : event.altKey
        ? "small"
        : "default";
    handleStep(event.key === "ArrowUp" ? 1 : -1, modifier);
  };

  const handleWheel = (event: React.WheelEvent<HTMLInputElement>) => {
    if (!wheel || !focused || disabled || readOnly) return;
    event.preventDefault();
    handleStep(event.deltaY < 0 ? 1 : -1, "default");
  };

  const inputClassName = cn(
    "h-8 w-full min-w-0 rounded-2xl border border-transparent bg-input/50 py-1 pr-9 pl-2.5 text-base tabular-nums transition-[color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
    grouped &&
      "rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
    className,
  );

  const inputId = htmlInputId(field.form.formId, field.name);
  const useUnformattedEditing = isCurrencyNumber;
  const displayValue = !focused
    ? blurredDisplayValue
    : useUnformattedEditing
      ? (draft ?? canonicalString)
      : undefined;

  return usePart(
    primitive,
    "root",
    {},
    {
      className: grouped ? "min-w-0 flex-1" : undefined,
      children: usePart(
        primitive,
        "group",
        {},
        {
          className: "relative",
          children: (
            <>
              {usePart(
                primitive,
                "control",
                {},
                {
                  render: (slotProps) => {
                    const { ref: controlRef, ...restSlotProps } =
                      slotProps as typeof slotProps & {
                        ref?: React.Ref<HTMLInputElement>;
                      };
                    return (
                      <NumericFormat
                        {...restSlotProps}
                        {...control}
                        getInputRef={controlRef}
                        customInput={DisplayInput}
                        displayValue={displayValue}
                        onSyncFocus={handleFocus}
                        id={inputId}
                        name={field.name}
                        placeholder={placeholder}
                        disabled={disabled}
                        readOnly={readOnly}
                        required={required}
                        aria-invalid={isInvalid}
                        data-slot={
                          grouped
                            ? "input-group-control"
                            : restSlotProps["data-slot"]
                        }
                        className={inputClassName}
                        value={
                          focused ? (draft ?? canonicalString) : canonicalString
                        }
                        valueIsNumericString
                        allowNegative={allowNegative}
                        thousandSeparator={
                          useUnformattedEditing ? false : meta.thousandSeparator
                        }
                        thousandsGroupStyle={meta.thousandsGroupStyle}
                        decimalSeparator={
                          useUnformattedEditing ? "." : meta.decimalSeparator
                        }
                        decimalScale={
                          isBigInt
                            ? bigIntScale
                            : useUnformattedEditing
                              ? undefined
                              : meta.scale
                        }
                        prefix={useUnformattedEditing ? undefined : meta.prefix}
                        suffix={useUnformattedEditing ? undefined : meta.suffix}
                        inputMode={
                          isBigInt && bigIntScale === 0 ? "numeric" : "decimal"
                        }
                        onBlur={handleBlur}
                        onKeyDown={handleKeyDown}
                        onWheel={handleWheel}
                        onValueChange={handleNumericValueChange}
                      />
                    );
                  },
                },
                "input",
              )}
              <div className="absolute inset-y-0.5 right-1 grid w-6 grid-rows-2 overflow-hidden rounded-r-full">
                {usePart(
                  primitive,
                  "increment",
                  {},
                  {
                    "aria-label": t`Increase`,
                    className: stepButtonClass,
                    onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) =>
                      event.preventDefault(),
                    children: (
                      <ChevronUpIcon aria-hidden="true" className="size-3.5" />
                    ),
                  },
                  "button",
                )}
                {usePart(
                  primitive,
                  "decrement",
                  {},
                  {
                    "aria-label": t`Decrease`,
                    className: stepButtonClass,
                    onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) =>
                      event.preventDefault(),
                    children: (
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="size-3.5"
                      />
                    ),
                  },
                  "button",
                )}
              </div>
            </>
          ),
        },
      ),
    },
  );
}
