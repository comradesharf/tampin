---
name: formatters
description: Format numbers, bigints, dates, protobuf Timestamps, and ranges with locale-reactive Tampin formatter components and the useFormatter hook.
---

# Format values in Tampin

Install the formatter items you need from the registry:

```sh
npx shadcn@latest add comradesharf/tampin/use-formatter
npx shadcn@latest add comradesharf/tampin/number-formatter
npx shadcn@latest add comradesharf/tampin/date-time-formatter
```

`number-formatter` and `date-time-formatter` automatically depend on `use-formatter`. All three require an active Lingui `I18nProvider`.

## Choose the right API

- **JSX contexts** (table cells, cards, labels, descriptions): use `NumberFormatter`, `NumberRangeFormatter`, `DateTimeFormatter`, or `DateTimeRangeFormatter`.
- **String contexts** (`aria-label`, `title`, placeholders, CSV exports, computed text): use `useFormatter()`.

## Components

### `NumberFormatter` / `NumberRangeFormatter`

Import from `@/components/tampin/ui/number-formatter`.

- Accepts `value?: number | bigint | null` (or `start` / `end` for `NumberRangeFormatter`).
- Accepts optional `locale?: Intl.LocalesArgument`, `options?: Intl.NumberFormatOptions`, and `defaultValue?: ReactNode` (defaults to `"--"`).
- Renders a `<span>` forwarding standard span props.
- Preserves `0` and full `bigint` precision; falls back to `defaultValue` for `null`, `undefined`, non-finite numbers (`NaN`, `Infinity`), or inverted ranges (`start > end`).

```tsx
<NumberFormatter
  value={1234.5}
  options={{ style: "currency", currency: "USD" }}
/>
<NumberRangeFormatter start={1000} end={2500.5} />
```

### `DateTimeFormatter` / `DateTimeRangeFormatter`

Import from `@/components/tampin/ui/date-time-formatter`.

- Accepts `value?: Timestamp | Date | null` (or `start` / `end` for `DateTimeRangeFormatter`).
- Accepts optional `locale?: Intl.LocalesArgument`, `options?: Intl.DateTimeFormatOptions` (defaults to `{ dateStyle: "medium", timeStyle: "medium" }`), and `defaultValue?: ReactNode` (defaults to `"--"`).
- `DateTimeFormatter` renders a semantic `<time dateTime={date.toISOString()}>` element; `DateTimeRangeFormatter` renders a `<span>`.
- Falls back to `defaultValue` for missing/invalid dates or inverted ranges (`start > end`).

```tsx
<DateTimeFormatter value={user.createTime} />
<DateTimeRangeFormatter start={startTime} end={endTime} />
```

## Hook: `useFormatter`

Import from `@/hooks/use-formatter`.

Returns `{ formatNumber, formatNumberRange, formatDateTime, formatDateTimeRange }`. Tracks `i18n.locale` directly so callers re-render whenever Lingui activates a new locale. Each function accepts an optional config object `{ defaultValue?: string; locale?: Intl.LocalesArgument; options?: ... }` and defaults `defaultValue` to `"--"`.

```tsx
const { formatNumber, formatDateTime } = useFormatter();

return (
  <button
    aria-label={`Balance ${formatNumber(balance, { options: { style: "currency", currency: "USD" } })}`}
  >
    Updated {formatDateTime(updatedAt)}
  </button>
);
```
