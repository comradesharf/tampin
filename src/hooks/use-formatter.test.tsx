import { create } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";
import { useFormatter } from "./use-formatter";

test("useFormatter formats numbers and number ranges with locale reactivity, options, and bigint precision", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, de: {} } });

  function Harness() {
    const { formatNumber, formatNumberRange } = useFormatter();

    return (
      <div>
        <input
          aria-label={`Item ${formatNumber(1234.5)}`}
          data-testid="input"
        />
        <span data-testid="zero">
          {formatNumber(0, { defaultValue: "Missing" })}
        </span>
        <span data-testid="currency">
          {formatNumber(12.5, {
            locale: "en-US",
            options: { style: "currency", currency: "USD" },
          })}
        </span>
        <span data-testid="range">{formatNumberRange(1000, 2500.5)}</span>
        <span data-testid="bigint-range">
          {formatNumberRange(9007199254740993n, 9007199254740999n)}
        </span>
      </div>
    );
  }

  await render(
    <I18nProvider i18n={i18n}>
      <Harness />
    </I18nProvider>,
  );

  const input = document.querySelector('[data-testid="input"]')!;
  const range = document.querySelector('[data-testid="range"]')!;
  expect(input.getAttribute("aria-label")).toBe("Item 1,234.5");
  expect(document.querySelector('[data-testid="zero"]')?.textContent).toBe("0");
  expect(document.querySelector('[data-testid="currency"]')?.textContent).toBe(
    "$12.50",
  );
  expect(range.textContent).toBe(
    new Intl.NumberFormat("en").formatRange(1000, 2500.5),
  );
  expect(
    document.querySelector('[data-testid="bigint-range"]')?.textContent,
  ).toBe(
    new Intl.NumberFormat("en").formatRange(
      9007199254740993n,
      9007199254740999n,
    ),
  );

  await act(async () => i18n.activate("de"));
  expect(input.getAttribute("aria-label")).toBe("Item 1.234,5");
  expect(range.textContent).toBe(
    new Intl.NumberFormat("de").formatRange(1000, 2500.5),
  );
});

test("useFormatter formats Date, Timestamp, and date/time ranges with locale reactivity and options", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, ms: {} } });
  const start = new Date("2026-01-01T00:00:00Z");
  const end = create(TimestampSchema, {
    seconds: BigInt(
      Math.floor(new Date("2026-01-03T12:00:00Z").getTime() / 1000),
    ),
    nanos: 0,
  });
  const preEpoch = create(TimestampSchema, {
    seconds: -1n,
    nanos: 123_000_000,
  });

  function Harness() {
    const { formatDateTime, formatDateTimeRange } = useFormatter();

    return (
      <div>
        <span data-testid="month">
          {formatDateTime(start, {
            options: { timeZone: "America/Los_Angeles", month: "long" },
          })}
        </span>
        <span data-testid="default-opts">
          {formatDateTime(start, { locale: "en-GB" })}
        </span>
        <span data-testid="pre-epoch">
          {formatDateTime(preEpoch, {
            locale: "en-GB",
            options: {
              timeZone: "UTC",
              fractionalSecondDigits: 3,
              second: "2-digit",
            },
          })}
        </span>
        <span data-testid="date-range">
          {formatDateTimeRange(start, end, {
            options: { timeZone: "UTC", dateStyle: "medium" },
          })}
        </span>
      </div>
    );
  }

  await render(
    <I18nProvider i18n={i18n}>
      <Harness />
    </I18nProvider>,
  );

  expect(document.querySelector('[data-testid="month"]')?.textContent).toBe(
    "December",
  );
  expect(
    document.querySelector('[data-testid="default-opts"]')?.textContent,
  ).toBe(
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(start),
  );
  expect(document.querySelector('[data-testid="pre-epoch"]')?.textContent).toBe(
    "59.123",
  );
  expect(
    document.querySelector('[data-testid="date-range"]')?.textContent,
  ).toBe(
    new Intl.DateTimeFormat("en", {
      timeZone: "UTC",
      dateStyle: "medium",
    }).formatRange(start, new Date("2026-01-03T12:00:00Z")),
  );

  await act(async () => i18n.activate("ms"));
  expect(document.querySelector('[data-testid="month"]')?.textContent).toBe(
    "Disember",
  );
  expect(
    document.querySelector('[data-testid="date-range"]')?.textContent,
  ).toBe(
    new Intl.DateTimeFormat("ms", {
      timeZone: "UTC",
      dateStyle: "medium",
    }).formatRange(start, new Date("2026-01-03T12:00:00Z")),
  );
});

test("useFormatter returns fallback strings for missing, invalid, or inverted values", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const earlier = new Date("2026-12-10T08:30:00Z");
  const later = new Date("2026-12-12T08:30:00Z");

  function Harness() {
    const {
      formatNumber,
      formatNumberRange,
      formatDateTime,
      formatDateTimeRange,
    } = useFormatter();

    return (
      <div>
        <span data-testid="num-missing">{formatNumber(undefined)}</span>
        <span data-testid="num-nan">
          {formatNumber(NaN, { defaultValue: "Invalid number" })}
        </span>
        <span data-testid="num-empty">
          {formatNumber(Infinity, { defaultValue: "" })}
        </span>
        <span data-testid="num-range-inverted">
          {formatNumberRange(10, 5, { defaultValue: "Inverted" })}
        </span>
        <span data-testid="num-range-missing">
          {formatNumberRange(1, null)}
        </span>
        <span data-testid="date-missing">{formatDateTime(null)}</span>
        <span data-testid="date-invalid">
          {formatDateTime(new Date(NaN), { defaultValue: "Invalid date" })}
        </span>
        <span data-testid="date-range-inverted">
          {formatDateTimeRange(later, earlier, { defaultValue: "Inverted" })}
        </span>
        <span data-testid="date-range-empty">
          {formatDateTimeRange(earlier, undefined, { defaultValue: "" })}
        </span>
      </div>
    );
  }

  await render(
    <I18nProvider i18n={i18n}>
      <Harness />
    </I18nProvider>,
  );

  expect(
    document.querySelector('[data-testid="num-missing"]')?.textContent,
  ).toBe("--");
  expect(document.querySelector('[data-testid="num-nan"]')?.textContent).toBe(
    "Invalid number",
  );
  expect(document.querySelector('[data-testid="num-empty"]')?.textContent).toBe(
    "",
  );
  expect(
    document.querySelector('[data-testid="num-range-inverted"]')?.textContent,
  ).toBe("Inverted");
  expect(
    document.querySelector('[data-testid="num-range-missing"]')?.textContent,
  ).toBe("--");
  expect(
    document.querySelector('[data-testid="date-missing"]')?.textContent,
  ).toBe("--");
  expect(
    document.querySelector('[data-testid="date-invalid"]')?.textContent,
  ).toBe("Invalid date");
  expect(
    document.querySelector('[data-testid="date-range-inverted"]')?.textContent,
  ).toBe("Inverted");
  expect(
    document.querySelector('[data-testid="date-range-empty"]')?.textContent,
  ).toBe("");
});
