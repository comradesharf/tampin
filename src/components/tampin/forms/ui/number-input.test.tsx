import { Input } from "@/components/ui/input";
import { useAppForm } from "@/components/tampin/forms/base";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";
import { createAgent } from "@ui-sdk/react/agent";

const agent = createAgent();

function QuantityForm({
  grouped = false,
  formatOptions,
}: {
  grouped?: boolean;
  formatOptions?: Intl.NumberFormatOptions;
}) {
  const form = useAppForm({
    defaultValues: { quantity: 1234567.5 as number | undefined },
  });
  return (
    <form.AppField name="quantity">
      {(field) => (
        <>
          <field.FieldLabel>Quantity</field.FieldLabel>
          {grouped ? (
            <field.InputGroup>
              <field.InputGroupAddon>kg</field.InputGroupAddon>
              <field.InputGroupNumberInput step={0.5} />
            </field.InputGroup>
          ) : (
            <field.NumberInput
              min={-10}
              step={formatOptions ? 0.0001 : 0.5}
              formatOptions={formatOptions}
            />
          )}
          <output>{JSON.stringify(field.state.value) ?? "empty"}</output>
        </>
      )}
    </form.AppField>
  );
}

test.each([
  ["en-US", "1,234,567.5", "-2.5"],
  ["de-DE", "1.234.567,5", "-2,5"],
  ["en-IN", "12,34,567.5", "-2.5"],
])(
  "NumberInput formats %s and stores numeric values",
  async (locale, display, edit) => {
    const i18n = setupI18n({ locale, messages: { [locale]: {} } });
    await render(
      <I18nProvider i18n={i18n}>
        <QuantityForm />
      </I18nProvider>,
    );
    const input = page.getByRole("textbox", { name: "Quantity" });
    await expect.element(input).toBeVisible();
    expect(agent.snapshot().some((entry) => entry.label === "Quantity")).toBe(
      true,
    );
    await expect.element(input).toHaveValue(display);
    await input.fill(edit);
    await expect.element(page.getByText("-2.5")).toBeVisible();
    await input.fill("");
    await input.blur();
    await expect.element(input).toHaveValue("");
    await expect.element(page.getByText("empty")).toBeVisible();
  },
);

test("currency formatting preserves partial edits and applies on blur", async () => {
  const i18n = setupI18n({ locale: "en-MY", messages: { "en-MY": {} } });
  const formatOptions = {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 2,
  } as const;
  const formatter = new Intl.NumberFormat("en-MY", formatOptions);
  await render(
    <I18nProvider i18n={i18n}>
      <QuantityForm formatOptions={formatOptions} />
    </I18nProvider>,
  );
  const input = page.getByRole("textbox", { name: "Quantity" });
  await expect.element(input).toHaveValue(formatter.format(1234567.5));
  await input.focus();
  await expect.element(input).toHaveValue("1234567.5");
  for (const value of ["-", "-1", "-1.", "-1.0", "-1.05"]) {
    await input.fill(value);
    await expect.element(input).toHaveValue(value);
  }
  await input.blur();
  await expect.element(input).toHaveValue(formatter.format(-1.05));
  await expect.element(page.getByText("-1.05")).toBeVisible();

  await input.focus();
  await input.fill("1.2345");
  await input.blur();
  await expect.element(input).toHaveValue(formatter.format(1.2345));
  await expect.element(page.getByText("1.2345")).toBeVisible();

  await input.focus();
  await expect.element(input).toHaveValue("1.2345");
});

test("NumberInput matches Input with stacked controls on the right", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <QuantityForm />
      <Input aria-label="Reference" />
    </I18nProvider>,
  );
  const input = page.getByRole("textbox", { name: "Quantity" });
  const increase = page.getByRole("button", { name: "Increase" });
  const decrease = page.getByRole("button", { name: "Decrease" });
  const standard = page.getByRole("textbox", { name: "Reference" });
  await expect.element(input).toBeVisible();
  await expect.element(standard).toBeVisible();
  const inputs = container.querySelectorAll("input");
  const inputEl = inputs[0]!;
  const groupEl = inputEl.closest('[data-slot="input-group"]')!;
  const standardEl = inputs[1]!;
  for (const property of [
    "height",
    "borderRadius",
    "borderColor",
    "backgroundColor",
  ] as const) {
    expect(getComputedStyle(groupEl)[property]).toBe(
      getComputedStyle(standardEl)[property],
    );
  }
  for (const property of ["paddingLeft", "fontSize", "textAlign"] as const) {
    expect(getComputedStyle(inputEl)[property]).toBe(
      getComputedStyle(standardEl)[property],
    );
  }

  const field = groupEl.getBoundingClientRect();
  const up = container
    .querySelector('button[aria-label="Increase"]')!
    .getBoundingClientRect();
  const down = container
    .querySelector('button[aria-label="Decrease"]')!
    .getBoundingClientRect();
  expect(increase).toBeTruthy();
  expect(decrease).toBeTruthy();
  expect(up.left).toBeGreaterThan(field.left + field.width / 2);
  expect(up.top).toBeGreaterThan(field.top);
  expect(up.right).toBeLessThan(field.right);
  expect(up.left).toBe(down.left);
  expect(up.bottom).toBeLessThanOrEqual(down.top);
  expect(down.bottom).toBeLessThan(field.bottom);

  const upEl = container.querySelector('button[aria-label="Increase"]')!;
  const downEl = container.querySelector('button[aria-label="Decrease"]')!;
  for (const [el, rect] of [
    [upEl, up],
    [downEl, down],
  ] as const) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    expect(document.elementFromPoint(cx, cy)?.closest("button")).toBe(el);
  }
});

test("buttons, keyboard and agent steps update the same numeric field", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  await render(
    <I18nProvider i18n={i18n}>
      <QuantityForm />
    </I18nProvider>,
  );
  const input = page.getByRole("textbox", { name: "Quantity" });
  await expect.element(input).toBeVisible();
  expect(agent.snapshot().map((entry) => entry.label)).toEqual(["Quantity"]);
  const result = await agent.act({
    steps: [{ ref: "Quantity", action: "setValue", args: [2] }],
  });
  expect(result.ok).toBe(true);
  await expect.element(page.getByText("2")).toBeVisible();
  await input.focus();
  for (const [key, value] of [
    ["ArrowUp", "2.5"],
    ["ArrowDown", "2"],
  ]) {
    await page.keyboard.press(key);
    await expect.element(page.getByText(value)).toBeVisible();
  }
  const increase = page.getByRole("button", { name: "Increase" });
  const decrease = page.getByRole("button", { name: "Decrease" });
  await increase.click();
  await expect.element(page.getByText("2.5")).toBeVisible();
  await decrease.click();
  await expect.element(page.getByText("2")).toBeVisible();

  await input.fill("-11");
  await input.blur();
  await expect.element(page.getByText("-10")).toBeVisible();
  await expect.element(decrease).toHaveAttribute("data-disabled");
});

test("InputGroupNumberInput steps beside an addon without duplicate registration", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <QuantityForm grouped />
    </I18nProvider>,
  );
  const input = page.getByRole("textbox", { name: "Quantity" });
  const addon = page.getByText("kg");
  await expect.element(input).toBeVisible();
  await expect.element(addon).toBeVisible();
  const inputEl = container.querySelector<HTMLInputElement>("input")!;
  const addonEl = container.querySelector('[data-slot="input-group-addon"]')!;
  expect(inputEl.dataset.slot).toBe("input-group-control");
  expect(inputEl.closest('[data-slot="input-group"]')?.contains(addonEl)).toBe(
    true,
  );
  expect(getComputedStyle(inputEl).borderWidth).toBe("0px");
  expect(inputEl.getBoundingClientRect().left).toBeGreaterThanOrEqual(
    addonEl.getBoundingClientRect().right,
  );
  expect(agent.snapshot().map((entry) => entry.label)).toEqual(["Quantity"]);
  await addon.click();
  expect(document.activeElement).toBe(inputEl);
  await page.getByRole("button", { name: "Increase" }).click();
  await expect.element(page.getByText("1234568")).toBeVisible();
});

function BigIntForm({
  initialValue,
  formatOptions,
  min,
  max,
  step,
}: {
  initialValue?: bigint;
  formatOptions?: Intl.NumberFormatOptions;
  min?: bigint;
  max?: bigint;
  step?: bigint;
}) {
  const form = useAppForm({
    defaultValues: { amount: initialValue as bigint | undefined },
  });
  return (
    <form.AppField name="amount">
      {(field) => (
        <>
          <field.FieldLabel>Amount</field.FieldLabel>
          <field.NumberInput
            type="bigint"
            min={min}
            max={max}
            step={step}
            formatOptions={formatOptions}
          />
          <output>
            {field.state.value === undefined
              ? "empty"
              : `${field.state.value.toString()}n`}
          </output>
        </>
      )}
    </form.AppField>
  );
}

test.each([
  ["en-US", "9,007,199,254,740,993,123,456", "9007199254740993999999"],
  ["de-DE", "9.007.199.254.740.993.123.456", "9007199254740993999999"],
])(
  "NumberInput bigint mode formats %s and preserves exact integers",
  async (locale, display, edit) => {
    const i18n = setupI18n({ locale, messages: { [locale]: {} } });
    await render(
      <I18nProvider i18n={i18n}>
        <BigIntForm initialValue={9007199254740993123456n} />
      </I18nProvider>,
    );
    const input = page.getByRole("textbox", { name: "Amount" });
    await expect.element(input).toHaveValue(display);
    await input.fill(edit);
    await expect.element(page.getByText(`${edit}n`)).toBeVisible();
    await input.fill("");
    await input.blur();
    await expect.element(input).toHaveValue("");
    await expect.element(page.getByText("empty")).toBeVisible();
  },
);

test("NumberInput bigint mode supports scaled minor units, clamping, and stepping", async () => {
  const i18n = setupI18n({ locale: "en-US", messages: { "en-US": {} } });
  const formatOptions = {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  } as const;
  await render(
    <I18nProvider i18n={i18n}>
      <BigIntForm
        initialValue={123456750n}
        min={0n}
        max={123456950n}
        step={100n}
        formatOptions={formatOptions}
      />
    </I18nProvider>,
  );
  const input = page.getByRole("textbox", { name: "Amount" });
  await expect.element(input).toHaveValue("$1,234,567.50");

  await input.fill("123.4599");
  await expect.element(page.getByText("12345n")).toBeVisible();
  await input.blur();
  await expect.element(input).toHaveValue("$123.45");

  const increase = page.getByRole("button", { name: "Increase" });
  const decrease = page.getByRole("button", { name: "Decrease" });
  await increase.click();
  await expect.element(page.getByText("12445n")).toBeVisible();
  await decrease.click();
  await expect.element(page.getByText("12345n")).toBeVisible();

  const result = await agent.act({
    steps: [{ ref: "Amount", action: "setValue", args: ["1234569.50"] }],
  });
  expect(result.ok).toBe(true);
  await expect.element(page.getByText("123456950n")).toBeVisible();
  await expect.element(increase).toHaveAttribute("data-disabled");
});
