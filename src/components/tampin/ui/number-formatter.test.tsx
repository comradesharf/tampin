import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";
import { NumberFormatter, NumberRangeFormatter } from "./number-formatter";

test("supports custom default values while preserving zero", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <NumberFormatter defaultValue={<span>Not recorded</span>} />
      <NumberFormatter value={NaN} defaultValue="Invalid number" />
      <NumberFormatter value={null} defaultValue={null} />
      <NumberFormatter value={0} defaultValue="Missing" aria-label="Zero" />
    </I18nProvider>,
  );
  expect(document.body.textContent).toContain("Not recorded");
  expect(document.body.textContent).toContain("Invalid number");
  expect(document.body.textContent).not.toContain("--");
  expect(document.body.textContent).not.toContain("Missing");
  expect(document.querySelector('[aria-label="Zero"]')?.textContent).toBe("0");
});

test("formats numbers in the active language and reacts to language changes", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, de: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <NumberFormatter value={1234.5} aria-label="Total" className="total" />
    </I18nProvider>,
  );

  const total = document.querySelector('[aria-label="Total"]')!;
  expect(total.textContent).toBe("1,234.5");
  expect(total.className).toBe("total");
  await act(async () => i18n.activate("de"));
  expect(total.textContent).toBe("1.234,5");
});

test.each([
  [12.5, { style: "currency", currency: "USD" }, "$12.50"],
  [0.125, { style: "percent", maximumFractionDigits: 1 }, "12.5%"],
  [0, {}, "0"],
  [-1234.5, {}, "-1,234.5"],
  [9007199254740993n, {}, "9,007,199,254,740,993"],
] as const)(
  "formats %s with explicit locale and options",
  async (value, options, expected) => {
    const i18n = setupI18n({ locale: "de", messages: { de: {} } });
    await render(
      <I18nProvider i18n={i18n}>
        <NumberFormatter
          value={value}
          locale="en-US"
          options={options}
          aria-label="Total"
        />
      </I18nProvider>,
    );
    expect(document.querySelector('[aria-label="Total"]')?.textContent).toBe(
      expected,
    );
  },
);

test.each([undefined, null, NaN, Infinity, -Infinity])(
  "renders a placeholder for missing or non-finite values (%s)",
  async (value) => {
    const i18n = setupI18n({ locale: "en", messages: { en: {} } });
    await render(
      <I18nProvider i18n={i18n}>
        <div data-testid="result">
          <NumberFormatter value={value} />
        </div>
      </I18nProvider>,
    );
    expect(document.querySelector('[data-testid="result"]')?.textContent).toBe(
      "--",
    );
  },
);

test("NumberRangeFormatter formats number and bigint ranges and reacts to language changes", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, de: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <NumberRangeFormatter
        start={1000}
        end={2500.5}
        aria-label="Range"
        className="range"
      />
      <NumberRangeFormatter
        start={9007199254740993n}
        end={9007199254740999n}
        aria-label="BigIntRange"
      />
      <NumberRangeFormatter
        start={0}
        end={10}
        options={{ style: "currency", currency: "USD" }}
        locale="en-US"
        aria-label="CurrencyRange"
      />
    </I18nProvider>,
  );

  const range = document.querySelector('[aria-label="Range"]')!;
  expect(range.tagName).toBe("SPAN");
  expect(range.className).toBe("range");
  expect(range.textContent).toBe(
    new Intl.NumberFormat("en").formatRange(1000, 2500.5),
  );

  await act(async () => i18n.activate("de"));
  expect(range.textContent).toBe(
    new Intl.NumberFormat("de").formatRange(1000, 2500.5),
  );

  expect(
    document.querySelector('[aria-label="BigIntRange"]')?.textContent,
  ).toBe(
    new Intl.NumberFormat("de").formatRange(
      9007199254740993n,
      9007199254740999n,
    ),
  );
  expect(
    document.querySelector('[aria-label="CurrencyRange"]')?.textContent,
  ).toBe(
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).formatRange(0, 10),
  );
});

test("NumberRangeFormatter renders defaultValue for missing or non-finite endpoints", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <div data-testid="missing">
        <NumberRangeFormatter start={1} />
      </div>
      <div data-testid="nan">
        <NumberRangeFormatter start={NaN} end={10} defaultValue="Invalid" />
      </div>
      <div data-testid="inf">
        <NumberRangeFormatter
          start={0}
          end={Infinity}
          defaultValue={<span>Unbounded</span>}
        />
      </div>
      <div data-testid="inverted">
        <NumberRangeFormatter start={10} end={5} defaultValue="Inverted" />
      </div>
      <div data-testid="suppressed">
        <NumberRangeFormatter start={null} end={null} defaultValue={null} />
      </div>
    </I18nProvider>,
  );

  expect(document.querySelector('[data-testid="missing"]')?.textContent).toBe(
    "--",
  );
  expect(document.querySelector('[data-testid="nan"]')?.textContent).toBe(
    "Invalid",
  );
  expect(document.querySelector('[data-testid="inf"]')?.textContent).toBe(
    "Unbounded",
  );
  expect(document.querySelector('[data-testid="inverted"]')?.textContent).toBe(
    "Inverted",
  );
  expect(
    document.querySelector('[data-testid="suppressed"]')?.textContent,
  ).toBe("");
});
