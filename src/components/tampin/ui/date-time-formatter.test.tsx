import { create } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";
import {
  DateTimeFormatter,
  DateTimeRangeFormatter,
} from "./date-time-formatter";

test("supports a custom default value for missing and invalid dates", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <DateTimeFormatter defaultValue={<span>Not recorded</span>} />
      <DateTimeFormatter value={new Date(NaN)} defaultValue="Invalid date" />
      <DateTimeFormatter value={null} defaultValue={null} />
    </I18nProvider>,
  );
  expect(document.body.textContent).toContain("Not recorded");
  expect(document.body.textContent).toContain("Invalid date");
  expect(document.body.textContent).not.toContain("--");
  expect(document.querySelector("time")).toBeNull();
});

test("renders protobuf seconds and nanos as an instant with time attributes", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <DateTimeFormatter
        value={create(TimestampSchema, { seconds: -1n, nanos: 123_000_000 })}
        locale="en-GB"
        options={{
          timeZone: "UTC",
          fractionalSecondDigits: 3,
          second: "2-digit",
        }}
        className="created-at"
        aria-label="Created"
      />
    </I18nProvider>,
  );

  const time = document.querySelector("time")!;
  expect(time.dateTime).toBe("1969-12-31T23:59:59.123Z");
  expect(time.textContent).toBe("59.123");
  expect(time.className).toBe("created-at");
  expect(time.getAttribute("aria-label")).toBe("Created");
});

test("formats Date values in the active language and reacts to language changes", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, ms: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <DateTimeFormatter
        value={new Date("2026-01-01T00:00:00Z")}
        options={{ timeZone: "America/Los_Angeles", month: "long" }}
      />
    </I18nProvider>,
  );

  expect(document.querySelector("time")?.textContent).toBe("December");
  await act(async () => i18n.activate("ms"));
  expect(document.querySelector("time")?.textContent).toBe("Disember");
});

test("uses medium date and time by default and permits a locale override", async () => {
  const i18n = setupI18n({ locale: "ms", messages: { ms: {} } });
  const date = new Date("2026-12-10T08:30:00Z");
  await render(
    <I18nProvider i18n={i18n}>
      <DateTimeFormatter value={date} locale="en-GB" />
    </I18nProvider>,
  );
  expect(document.querySelector("time")?.textContent).toBe(
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(date),
  );
});

test.each([undefined, null, new Date(NaN)])(
  "renders a placeholder for missing or invalid values (%s)",
  async (value) => {
    const i18n = setupI18n({ locale: "en", messages: { en: {} } });
    await render(
      <I18nProvider i18n={i18n}>
        <div data-testid="result">
          <DateTimeFormatter value={value} />
        </div>
      </I18nProvider>,
    );
    expect(document.querySelector('[data-testid="result"]')?.textContent).toBe(
      "--",
    );
    expect(document.querySelector("time")).toBeNull();
  },
);

test("DateTimeRangeFormatter formats Date and Timestamp ranges and reacts to language changes", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {}, ms: {} } });
  const start = new Date("2026-12-10T08:30:00Z");
  const end = create(TimestampSchema, {
    seconds: BigInt(
      Math.floor(new Date("2026-12-12T10:30:00Z").getTime() / 1000),
    ),
    nanos: 0,
  });

  await render(
    <I18nProvider i18n={i18n}>
      <DateTimeRangeFormatter
        start={start}
        end={end}
        options={{ timeZone: "UTC", dateStyle: "medium" }}
        className="window"
        aria-label="Window"
      />
    </I18nProvider>,
  );

  const el = document.querySelector('[aria-label="Window"]')!;
  expect(el.tagName).toBe("SPAN");
  expect(el.className).toBe("window");
  expect(el.textContent).toBe(
    new Intl.DateTimeFormat("en", {
      timeZone: "UTC",
      dateStyle: "medium",
    }).formatRange(start, new Date("2026-12-12T10:30:00Z")),
  );

  await act(async () => i18n.activate("ms"));
  expect(el.textContent).toBe(
    new Intl.DateTimeFormat("ms", {
      timeZone: "UTC",
      dateStyle: "medium",
    }).formatRange(start, new Date("2026-12-12T10:30:00Z")),
  );
});

test("DateTimeRangeFormatter renders defaultValue for missing, invalid, or inverted ranges", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const earlier = new Date("2026-12-10T08:30:00Z");
  const later = new Date("2026-12-12T08:30:00Z");

  await render(
    <I18nProvider i18n={i18n}>
      <div data-testid="missing">
        <DateTimeRangeFormatter start={earlier} />
      </div>
      <div data-testid="invalid">
        <DateTimeRangeFormatter
          start={new Date(NaN)}
          end={later}
          defaultValue="Invalid range"
        />
      </div>
      <div data-testid="inverted">
        <DateTimeRangeFormatter
          start={later}
          end={earlier}
          defaultValue={<span>Inverted</span>}
        />
      </div>
      <div data-testid="suppressed">
        <DateTimeRangeFormatter start={null} end={null} defaultValue={null} />
      </div>
    </I18nProvider>,
  );

  expect(document.querySelector('[data-testid="missing"]')?.textContent).toBe(
    "--",
  );
  expect(document.querySelector('[data-testid="invalid"]')?.textContent).toBe(
    "Invalid range",
  );
  expect(document.querySelector('[data-testid="inverted"]')?.textContent).toBe(
    "Inverted",
  );
  expect(
    document.querySelector('[data-testid="suppressed"]')?.textContent,
  ).toBe("");
});
