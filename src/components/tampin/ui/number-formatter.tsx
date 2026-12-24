import { useLingui } from "@lingui/react";
import type { ComponentProps, ReactNode } from "react";
import { tryFormatNumber, tryFormatNumberRange } from "@/hooks/use-formatter";

export interface NumberFormatterProps extends Omit<
  ComponentProps<"span">,
  "children" | "defaultValue"
> {
  value?: number | bigint | null;
  defaultValue?: ReactNode;
  locale?: Intl.LocalesArgument;
  options?: Intl.NumberFormatOptions;
}

export interface NumberRangeFormatterProps extends Omit<
  ComponentProps<"span">,
  "children" | "defaultValue"
> {
  start?: number | bigint | null;
  end?: number | bigint | null;
  defaultValue?: ReactNode;
  locale?: Intl.LocalesArgument;
  options?: Intl.NumberFormatOptions;
}

export function NumberFormatter({
  value,
  defaultValue = "--",
  locale,
  options,
  ...props
}: NumberFormatterProps) {
  const { i18n } = useLingui();
  const formatted = tryFormatNumber(i18n.locale, value, { locale, options });

  if (formatted === null) {
    return <>{defaultValue}</>;
  }

  return <span {...props}>{formatted}</span>;
}

export function NumberRangeFormatter({
  start,
  end,
  defaultValue = "--",
  locale,
  options,
  ...props
}: NumberRangeFormatterProps) {
  const { i18n } = useLingui();
  const formatted = tryFormatNumberRange(i18n.locale, start, end, {
    locale,
    options,
  });

  if (formatted === null) {
    return <>{defaultValue}</>;
  }

  return <span {...props}>{formatted}</span>;
}
