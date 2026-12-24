import type { Timestamp } from "@bufbuild/protobuf/wkt";
import { useLingui } from "@lingui/react";
import type { ComponentProps, ReactNode } from "react";
import {
  toValidDate,
  tryFormatDateTime,
  tryFormatDateTimeRange,
} from "@/hooks/use-formatter";

export interface DateTimeFormatterProps extends Omit<
  ComponentProps<"time">,
  "children" | "dateTime" | "defaultValue"
> {
  value?: Timestamp | Date | null;
  defaultValue?: ReactNode;
  locale?: Intl.LocalesArgument;
  options?: Intl.DateTimeFormatOptions;
}

export interface DateTimeRangeFormatterProps extends Omit<
  ComponentProps<"span">,
  "children" | "defaultValue"
> {
  start?: Timestamp | Date | null;
  end?: Timestamp | Date | null;
  defaultValue?: ReactNode;
  locale?: Intl.LocalesArgument;
  options?: Intl.DateTimeFormatOptions;
}

export function DateTimeFormatter({
  value,
  defaultValue = "--",
  locale,
  options,
  ...props
}: DateTimeFormatterProps) {
  const { i18n } = useLingui();
  const date = toValidDate(value);
  const formatted = date
    ? tryFormatDateTime(i18n.locale, date, { locale, options })
    : null;

  if (!date || formatted === null) {
    return <>{defaultValue}</>;
  }

  return (
    <time suppressHydrationWarning {...props} dateTime={date.toISOString()}>
      {formatted}
    </time>
  );
}

export function DateTimeRangeFormatter({
  start,
  end,
  defaultValue = "--",
  locale,
  options,
  ...props
}: DateTimeRangeFormatterProps) {
  const { i18n } = useLingui();
  const formatted = tryFormatDateTimeRange(i18n.locale, start, end, {
    locale,
    options,
  });

  if (formatted === null) {
    return <>{defaultValue}</>;
  }

  return (
    <span suppressHydrationWarning {...props}>
      {formatted}
    </span>
  );
}
