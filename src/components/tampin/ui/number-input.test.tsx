import { Input } from "@/components/ui/input";
import { useAppForm } from "@/components/tampin/forms/base";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { expect, test } from "@rstest/core";
import { fireEvent, render } from "@testing-library/react";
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
    const view = render(
      <I18nProvider i18n={i18n}>
        <QuantityForm />
      </I18nProvider>,
    );
    const input = await view.findByRole("textbox", {
      name: "Quantity",
    });
    expect(agent.snapshot().some((entry) => entry.label === "Quantity")).toBe(
      true,
    );
    expect((input as HTMLInputElement).value).toBe(display);
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: edit } });
    await view.findByText("-2.5");
    fireEvent.input(input, { target: { value: "" } });
    fireEvent.blur(input);
    expect((input as HTMLInputElement).value).toBe("");
    await view.findByText("empty");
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
  const view = render(
    <I18nProvider i18n={i18n}>
      <QuantityForm formatOptions={formatOptions} />
    </I18nProvider>,
  );
  const input = (await view.findByRole("textbox", {
    name: "Quantity",
  })) as HTMLInputElement;
  expect(input.value).toBe(formatter.format(1234567.5));
  fireEvent.focus(input);
  expect(input.value).toBe("1234567.5");
  for (const value of ["-", "-1", "-1.", "-1.0", "-1.05"]) {
    fireEvent.input(input, { target: { value } });
    expect(input.value).toBe(value);
  }
  fireEvent.blur(input);
  expect(input.value).toBe(formatter.format(-1.05));
  await view.findByText("-1.05");

  fireEvent.focus(input);
  fireEvent.input(input, { target: { value: "1.2345" } });
  fireEvent.blur(input);
  expect(input.value).toBe(formatter.format(1.2345));
  await view.findByText("1.2345");

  fireEvent.focus(input);
  expect(input.value).toBe("1.2345");
});

test("NumberInput matches Input with stacked controls on the right", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const view = render(
    <I18nProvider i18n={i18n}>
      <QuantityForm />
    </I18nProvider>,
  );
  const input = await view.findByRole("textbox", { name: "Quantity" });
  const increase = view.getByRole("button", { name: "Increase" });
  const decrease = view.getByRole("button", { name: "Decrease" });
  const reference = render(<Input aria-label="Reference" />);
  const standard = reference.getByRole("textbox", { name: "Reference" });
  for (const property of [
    "height",
    "borderRadius",
    "borderColor",
    "backgroundColor",
    "paddingLeft",
    "fontSize",
    "textAlign",
  ] as const) {
    expect(getComputedStyle(input)[property]).toBe(
      getComputedStyle(standard)[property],
    );
  }

  const field = input.getBoundingClientRect();
  const up = increase.getBoundingClientRect();
  const down = decrease.getBoundingClientRect();
  expect(up.left).toBeGreaterThan(field.left + field.width / 2);
  expect(up.top).toBeGreaterThan(field.top);
  expect(up.right).toBeLessThan(field.right);
  expect(up.left).toBe(down.left);
  expect(up.bottom).toBeLessThanOrEqual(down.top);
  expect(down.bottom).toBeLessThan(field.bottom);

  for (const button of [up, down]) {
    const edge = button === up ? button.top + 2 : button.bottom - 2;
    expect(document.elementFromPoint(button.right - 3, edge)).toBe(input);
  }
});

test("buttons, keyboard and agent steps update the same numeric field", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const view = render(
    <I18nProvider i18n={i18n}>
      <QuantityForm />
    </I18nProvider>,
  );
  const input = await view.findByRole("textbox", { name: "Quantity" });
  expect(agent.snapshot().map((entry) => entry.label)).toEqual(["Quantity"]);
  const result = await agent.act({
    steps: [{ ref: "Quantity", action: "setValue", args: [2] }],
  });
  expect(result.ok).toBe(true);
  await view.findByText("2");
  input.focus();
  for (const [key, value] of [
    ["ArrowUp", "2.5"],
    ["ArrowDown", "2"],
  ]) {
    fireEvent.keyDown(input, { key });
    fireEvent.keyUp(input, { key });
    await view.findByText(value);
  }
  const increase = view.getByRole("button", { name: "Increase" });
  const decrease = view.getByRole("button", { name: "Decrease" });
  fireEvent.click(increase);
  await view.findByText("2.5");
  fireEvent.click(decrease);
  await view.findByText("2");

  fireEvent.input(input, { target: { value: "-11" } });
  fireEvent.blur(input);
  await view.findByText("-10");
  expect(decrease.hasAttribute("data-disabled")).toBe(true);
});

test("InputGroupNumberInput steps beside an addon without duplicate registration", async () => {
  const i18n = setupI18n({ locale: "en", messages: { en: {} } });
  const view = render(
    <I18nProvider i18n={i18n}>
      <QuantityForm grouped />
    </I18nProvider>,
  );
  const input = await view.findByRole("textbox", { name: "Quantity" });
  const addon = view.getByText("kg");
  expect(input.dataset.slot).toBe("input-group-control");
  expect(input.closest('[data-slot="input-group"]')?.contains(addon)).toBe(
    true,
  );
  expect(getComputedStyle(input).borderWidth).toBe("0px");
  expect(input.getBoundingClientRect().left).toBeGreaterThanOrEqual(
    addon.getBoundingClientRect().right,
  );
  expect(agent.snapshot().map((entry) => entry.label)).toEqual(["Quantity"]);
  fireEvent.click(addon);
  expect(document.activeElement).toBe(input);
  fireEvent.click(view.getByRole("button", { name: "Increase" }));
  await view.findByText("1234568");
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
    const view = render(
      <I18nProvider i18n={i18n}>
        <BigIntForm initialValue={9007199254740993123456n} />
      </I18nProvider>,
    );
    const input = (await view.findByRole("textbox", {
      name: "Amount",
    })) as HTMLInputElement;
    expect(input.value).toBe(display);
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: edit } });
    await view.findByText(`${edit}n`);
    fireEvent.input(input, { target: { value: "" } });
    fireEvent.blur(input);
    expect(input.value).toBe("");
    await view.findByText("empty");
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
  const view = render(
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
  const input = (await view.findByRole("textbox", {
    name: "Amount",
  })) as HTMLInputElement;
  expect(input.value).toBe("$1,234,567.50");

  fireEvent.focus(input);
  fireEvent.input(input, { target: { value: "123.4599" } });
  await view.findByText("12345n");
  fireEvent.blur(input);
  expect(input.value).toBe("$123.45");

  const increase = view.getByRole("button", { name: "Increase" });
  const decrease = view.getByRole("button", { name: "Decrease" });
  fireEvent.click(increase);
  await view.findByText("12445n");
  fireEvent.click(decrease);
  await view.findByText("12345n");

  const result = await agent.act({
    steps: [{ ref: "Amount", action: "setValue", args: ["1234569.50"] }],
  });
  expect(result.ok).toBe(true);
  await view.findByText("123456950n");
  expect(increase.hasAttribute("data-disabled")).toBe(true);
});
