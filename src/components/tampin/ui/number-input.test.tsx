import { useState } from "react";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";
import {
  InputGroupNumberInput,
  NumberInput,
} from "@/components/tampin/ui/number-input";

async function renderWithI18n(ui: React.ReactNode, locale = "en-US") {
  const i18n = setupI18n({ locale, messages: { [locale]: {} } });
  return render(<I18nProvider i18n={i18n}>{ui}</I18nProvider>);
}

test("uncontrolled NumberInput initializes from defaultValue, steps, clamps on blur, and clears", async () => {
  const changes: Array<number | undefined> = [];
  const { container } = await renderWithI18n(
    <>
      <label htmlFor="qty">Quantity</label>
      <NumberInput
        id="qty"
        name="quantity"
        defaultValue={10}
        min={0}
        max={12}
        step={2}
        onValueChange={(next) => changes.push(next)}
      />
    </>,
  );

  const input = page.getByRole("textbox", { name: "Quantity" });
  await expect.element(input).toBeVisible();
  const inputEl = container.querySelector<HTMLInputElement>("input")!;
  expect(inputEl.value).toBe("10");
  expect(inputEl.name).toBe("quantity");

  await page.getByRole("button", { name: "Increase" }).click();
  await expect.element(input).toHaveValue("12");
  expect(changes.at(-1)).toBe(12);

  await input.fill("50");
  await input.blur();
  await expect.element(input).toHaveValue("12");
  expect(changes.at(-1)).toBe(12);

  await input.fill("");
  await input.blur();
  await expect.element(input).toHaveValue("");
  expect(changes.at(-1)).toBeUndefined();
});

test("uncontrolled bigint NumberInput formats scaled minor units and steps", async () => {
  const changes: Array<bigint | undefined> = [];
  await renderWithI18n(
    <>
      <label htmlFor="amount">Amount</label>
      <NumberInput
        id="amount"
        type="bigint"
        defaultValue={12345n}
        step={50n}
        formatOptions={{ style: "currency", currency: "USD" }}
        onValueChange={(next) => changes.push(next)}
      />
    </>,
    "en-US",
  );

  const input = page.getByRole("textbox", { name: "Amount" });
  await expect.element(input).toHaveValue("$123.45");

  await page.getByRole("button", { name: "Increase" }).click();
  await expect.element(input).toHaveValue("$123.95");
  expect(changes.at(-1)).toBe(12395n);
});

test("controlled NumberInput handles explicit undefined and forwards onBlur and aria-invalid", async () => {
  let blurred = false;
  function Controlled() {
    const [value, setValue] = useState<number | undefined>(undefined);
    return (
      <>
        <label htmlFor="score">Score</label>
        <NumberInput
          id="score"
          name="score"
          value={value}
          onValueChange={setValue}
          onBlur={() => {
            blurred = true;
          }}
          aria-invalid
        />
        <output>{value === undefined ? "empty" : String(value)}</output>
      </>
    );
  }

  await renderWithI18n(<Controlled />);
  const input = page.getByRole("textbox", { name: "Score" });
  await expect.element(input).toHaveValue("");
  await expect.element(input).toHaveAttribute("aria-invalid", "true");
  await expect.element(page.getByText("empty")).toBeVisible();

  await input.fill("42");
  await expect.element(page.getByText("42")).toBeVisible();

  await input.blur();
  expect(blurred).toBe(true);
});

test("NumberInput formats de-DE locale and currency edit round-trip", async () => {
  const view = await renderWithI18n(
    <>
      <label htmlFor="price">Price</label>
      <NumberInput
        id="price"
        defaultValue={1234.5}
        formatOptions={{
          style: "currency",
          currency: "MYR",
          maximumFractionDigits: 2,
        }}
      />
    </>,
    "en-MY",
  );
  const formatter = new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 2,
  });
  const input = page.getByRole("textbox", { name: "Price" });
  await expect.element(input).toHaveValue(formatter.format(1234.5));

  await input.focus();
  await expect.element(input).toHaveValue("1234.5");
  await input.fill("99.95");
  await input.blur();
  await expect.element(input).toHaveValue(formatter.format(99.95));
  await view.unmount();

  await renderWithI18n(
    <>
      <label htmlFor="weight">Weight</label>
      <InputGroupNumberInput id="weight" defaultValue={1234567.5} />
    </>,
    "de-DE",
  );
  const weightInput = page.getByRole("textbox", { name: "Weight" });
  await expect.element(weightInput).toHaveValue("1.234.567,5");
  await expect
    .element(weightInput)
    .toHaveAttribute("data-slot", "input-group-control");
});
