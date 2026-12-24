import { create } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  DateTimeFormatter,
  DateTimeRangeFormatter,
} from "@/components/tampin/ui/date-time-formatter";
import {
  NumberFormatter,
  NumberRangeFormatter,
} from "@/components/tampin/ui/number-formatter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useFormatter } from "@/hooks/use-formatter";

export const Route = createFileRoute("/formatters")({
  component: RouteComponent,
});

type DemoLocale = "en-US" | "de-DE" | "ms-MY" | "en-GB";

const LOCALE_ITEMS: Array<{ value: DemoLocale; label: string }> = [
  { value: "en-US", label: "en-US" },
  { value: "de-DE", label: "de-DE" },
  { value: "ms-MY", label: "ms-MY" },
  { value: "en-GB", label: "en-GB" },
];

const SAMPLE_DATE = new Date("2026-12-10T08:30:00Z");
const SAMPLE_END_TIMESTAMP = create(TimestampSchema, {
  seconds: BigInt(
    Math.floor(new Date("2026-12-12T10:30:00Z").getTime() / 1000),
  ),
  nanos: 0,
});
const SAMPLE_BIGINT = 9007199254740993n;

function FormatterRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function StringContextExample() {
  const {
    formatNumber,
    formatNumberRange,
    formatDateTime,
    formatDateTimeRange,
  } = useFormatter();

  const formattedCurrency = formatNumber(1234.5, {
    options: { style: "currency", currency: "USD" },
  });
  const formattedRange = formatNumberRange(1000, 2500.5);
  const formattedDate = formatDateTime(SAMPLE_DATE, {
    options: { timeZone: "UTC", dateStyle: "medium" },
  });
  const formattedWindow = formatDateTimeRange(
    SAMPLE_DATE,
    SAMPLE_END_TIMESTAMP,
    {
      options: { timeZone: "UTC", dateStyle: "medium" },
    },
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1 text-sm">
        <p className="text-muted-foreground">
          Range: <span data-testid="hook-number-range">{formattedRange}</span>
        </p>
        <p className="text-muted-foreground">
          Window: <span data-testid="hook-date-range">{formattedWindow}</span>
        </p>
      </div>
      <Button
        variant="outline"
        aria-label={`Balance ${formattedCurrency}, updated ${formattedDate}`}
        title={`Updated ${formattedDate}`}
      >
        Balance {formattedCurrency}
      </Button>
    </div>
  );
}

function RouteComponent() {
  const [locale, setLocale] = useState<DemoLocale>("en-US");

  const scopedI18n = useMemo(
    () => setupI18n({ locale, messages: { [locale]: {} } }),
    [locale],
  );

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2 py-6">
      <Card className="w-full max-w-2xl">
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <Trans>Formatters</Trans>
            </CardTitle>
            <CardDescription>
              <Trans>
                Locale-reactive number, bigint, date/time, protobuf Timestamp,
                and range formatting via JSX components and useFormatter.
              </Trans>
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="formatters-locale">
              <Trans>Locale</Trans>
            </Label>
            <Select
              items={LOCALE_ITEMS}
              value={locale}
              onValueChange={(next) => {
                if (next) setLocale(next as DemoLocale);
              }}
            >
              <SelectTrigger id="formatters-locale" className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCALE_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">
              <Trans>Numbers &amp; Ranges</Trans>
            </h2>
            <dl className="divide-y">
              <FormatterRow label={<Trans>Decimal</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <NumberFormatter
                    value={1234567.89}
                    data-testid="fmt-decimal"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Currency (USD)</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <NumberFormatter
                    value={1234.5}
                    options={{ style: "currency", currency: "USD" }}
                    data-testid="fmt-currency"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Percent</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <NumberFormatter
                    value={0.125}
                    options={{ style: "percent", maximumFractionDigits: 1 }}
                    data-testid="fmt-percent"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>BigInt precision</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <NumberFormatter
                    value={SAMPLE_BIGINT}
                    data-testid="fmt-bigint"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Range</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <NumberRangeFormatter
                    start={1000}
                    end={2500.5}
                    data-testid="fmt-number-range"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Fallback (null / NaN)</Trans>}>
                <span data-testid="fmt-number-fallback">
                  <I18nProvider i18n={scopedI18n}>
                    <NumberFormatter value={null} />
                  </I18nProvider>
                  {" / "}
                  <I18nProvider i18n={scopedI18n}>
                    <NumberFormatter value={NaN} defaultValue="Invalid" />
                  </I18nProvider>
                </span>
              </FormatterRow>
              <FormatterRow label={<Trans>Inverted range fallback</Trans>}>
                <span data-testid="fmt-inverted-fallback">
                  <I18nProvider i18n={scopedI18n}>
                    <NumberRangeFormatter
                      start={10}
                      end={5}
                      defaultValue="Inverted"
                    />
                  </I18nProvider>
                </span>
              </FormatterRow>
            </dl>
          </section>

          <Separator />

          <section className="space-y-2">
            <h2 className="text-sm font-semibold">
              <Trans>Dates, Protobuf Timestamps &amp; Ranges</Trans>
            </h2>
            <dl className="divide-y">
              <FormatterRow label={<Trans>Date (default medium)</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <DateTimeFormatter
                    value={SAMPLE_DATE}
                    data-testid="fmt-date"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow
                label={<Trans>Protobuf Timestamp (UTC long)</Trans>}
              >
                <I18nProvider i18n={scopedI18n}>
                  <DateTimeFormatter
                    value={SAMPLE_END_TIMESTAMP}
                    options={{ timeZone: "UTC", dateStyle: "long" }}
                    data-testid="fmt-timestamp"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Date/time range</Trans>}>
                <I18nProvider i18n={scopedI18n}>
                  <DateTimeRangeFormatter
                    start={SAMPLE_DATE}
                    end={SAMPLE_END_TIMESTAMP}
                    options={{ timeZone: "UTC", dateStyle: "medium" }}
                    data-testid="fmt-date-range"
                  />
                </I18nProvider>
              </FormatterRow>
              <FormatterRow label={<Trans>Invalid date fallback</Trans>}>
                <span data-testid="fmt-date-fallback">
                  <I18nProvider i18n={scopedI18n}>
                    <DateTimeFormatter
                      value={new Date(NaN)}
                      defaultValue="Not recorded"
                    />
                  </I18nProvider>
                </span>
              </FormatterRow>
            </dl>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              <Trans>useFormatter (string contexts)</Trans>
            </h2>
            <I18nProvider i18n={scopedI18n}>
              <StringContextExample />
            </I18nProvider>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
