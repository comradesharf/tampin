import { type Timestamp, timestampDate } from "@bufbuild/protobuf/wkt";
import { useLingui } from "@lingui/react";

export interface NumberFormatConfig {
  defaultValue?: string;
  locale?: Intl.LocalesArgument;
  options?: Intl.NumberFormatOptions;
}

export interface DateTimeFormatConfig {
  defaultValue?: string;
  locale?: Intl.LocalesArgument;
  options?: Intl.DateTimeFormatOptions;
}

export interface Formatter {
  formatNumber: (
    value?: number | bigint | null,
    config?: NumberFormatConfig,
  ) => string;
  formatNumberRange: (
    start?: number | bigint | null,
    end?: number | bigint | null,
    config?: NumberFormatConfig,
  ) => string;
  formatDateTime: (
    value?: Timestamp | Date | null,
    config?: DateTimeFormatConfig,
  ) => string;
  formatDateTimeRange: (
    start?: Timestamp | Date | null,
    end?: Timestamp | Date | null,
    config?: DateTimeFormatConfig,
  ) => string;
}

const DEFAULT_FALLBACK = "--";

const DEFAULT_DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  dateStyle: "medium",
  timeStyle: "medium",
};

function isValidNumber(
  value?: number | bigint | null,
): value is number | bigint {
  return value != null && (typeof value !== "number" || Number.isFinite(value));
}

/** Converts a protobuf `Timestamp` or `Date` into a finite `Date`, or `null`. */
export function toValidDate(value?: Timestamp | Date | null): Date | null {
  const date = value instanceof Date ? value : value && timestampDate(value);
  if (!date || !Number.isFinite(date.getTime())) {
    return null;
  }
  return date;
}

/** Formats a finite number or bigint for `activeLocale`, returning `null` if invalid. */
export function tryFormatNumber(
  activeLocale: string,
  value?: number | bigint | null,
  config?: Omit<NumberFormatConfig, "defaultValue">,
): string | null {
  if (!isValidNumber(value)) {
    return null;
  }
  const { locale, options } = config ?? {};
  return new Intl.NumberFormat(locale ?? activeLocale, options).format(value);
}

/** Formats a numeric interval for `activeLocale`, returning `null` if invalid or inverted. */
export function tryFormatNumberRange(
  activeLocale: string,
  start?: number | bigint | null,
  end?: number | bigint | null,
  config?: Omit<NumberFormatConfig, "defaultValue">,
): string | null {
  if (!isValidNumber(start) || !isValidNumber(end) || start > end) {
    return null;
  }
  const { locale, options } = config ?? {};
  try {
    return new Intl.NumberFormat(locale ?? activeLocale, options).formatRange(
      start,
      end,
    );
  } catch {
    return null;
  }
}

/** Formats a valid `Timestamp` or `Date` for `activeLocale`, returning `null` if invalid. */
export function tryFormatDateTime(
  activeLocale: string,
  value?: Timestamp | Date | null,
  config?: Omit<DateTimeFormatConfig, "defaultValue">,
): string | null {
  const date = toValidDate(value);
  if (!date) {
    return null;
  }
  const { locale, options = DEFAULT_DATE_TIME_OPTIONS } = config ?? {};
  return new Intl.DateTimeFormat(locale ?? activeLocale, options).format(date);
}

/** Formats a date/time interval for `activeLocale`, returning `null` if invalid or inverted. */
export function tryFormatDateTimeRange(
  activeLocale: string,
  start?: Timestamp | Date | null,
  end?: Timestamp | Date | null,
  config?: Omit<DateTimeFormatConfig, "defaultValue">,
): string | null {
  const startDate = toValidDate(start);
  const endDate = toValidDate(end);
  if (!startDate || !endDate || startDate.getTime() > endDate.getTime()) {
    return null;
  }
  const { locale, options = DEFAULT_DATE_TIME_OPTIONS } = config ?? {};
  try {
    return new Intl.DateTimeFormat(locale ?? activeLocale, options).formatRange(
      startDate,
      endDate,
    );
  } catch {
    return null;
  }
}

/**
 * Returns locale-reactive formatting functions for numbers, date/times, and
 * ranges in string contexts where JSX formatter components cannot be used.
 */
export function useFormatter(): Formatter {
  const { i18n } = useLingui();
  // Track the primitive locale string because Lingui mutates `i18n` in place on activation.
  const activeLocale = i18n.locale;

  const formatNumber = (
    value?: number | bigint | null,
    config?: NumberFormatConfig,
  ) =>
    tryFormatNumber(activeLocale, value, config) ??
    config?.defaultValue ??
    DEFAULT_FALLBACK;

  const formatNumberRange = (
    start?: number | bigint | null,
    end?: number | bigint | null,
    config?: NumberFormatConfig,
  ) =>
    tryFormatNumberRange(activeLocale, start, end, config) ??
    config?.defaultValue ??
    DEFAULT_FALLBACK;

  const formatDateTime = (
    value?: Timestamp | Date | null,
    config?: DateTimeFormatConfig,
  ) =>
    tryFormatDateTime(activeLocale, value, config) ??
    config?.defaultValue ??
    DEFAULT_FALLBACK;

  const formatDateTimeRange = (
    start?: Timestamp | Date | null,
    end?: Timestamp | Date | null,
    config?: DateTimeFormatConfig,
  ) =>
    tryFormatDateTimeRange(activeLocale, start, end, config) ??
    config?.defaultValue ??
    DEFAULT_FALLBACK;

  return {
    formatNumber,
    formatNumberRange,
    formatDateTime,
    formatDateTimeRange,
  };
}
