import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function RadioGroupForm() {
  const form = useAppForm({
    defaultValues: { method: 0 as number | string | null },
  });
  return (
    <form.AppForm>
      <form.AppField
        name="method"
        validators={{
          onBlur: ({ value }) =>
            value === 0 || value == null
              ? { message: "Select a method" }
              : undefined,
        }}
      >
        {(field) => (
          <>
            <form.FieldSet>
              <form.FieldLegend id="method-label">Method</form.FieldLegend>
              <field.RadioGroup aria-labelledby="method-label">
                <field.Field orientation="horizontal">
                  <field.RadioGroupItem value={0} />
                  <field.RadioGroupLabel value={0}>
                    Default
                  </field.RadioGroupLabel>
                </field.Field>
                {["0", "sms"].map((method) => (
                  <field.Field key={method} orientation="horizontal">
                    <field.RadioGroupItem value={method} />
                    <field.RadioGroupLabel value={method}>
                      {method}
                    </field.RadioGroupLabel>
                  </field.Field>
                ))}
                <field.Field orientation="horizontal">
                  <field.RadioGroupItem value={2} disabled />
                  <field.RadioGroupLabel value={2}>
                    Unavailable
                  </field.RadioGroupLabel>
                </field.Field>
              </field.RadioGroup>
              <field.FieldError />
            </form.FieldSet>
            <output>{JSON.stringify(field.state.value)}</output>
          </>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </form.AppForm>
  );
}

test("radio group preserves typed values, shadcn spacing, disabled options and reset", async () => {
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <RadioGroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("radio", { name: "Default" });
  await expect.element(first).toBeVisible();
  const group = container.querySelector('[data-slot="radio-group"]')!;
  expect(group.parentElement?.dataset.slot).toBe("field-set");
  expect(getComputedStyle(group).gap).toBe("12px");
  expect(getComputedStyle(group.parentElement!).gap).toBe("12px");
  await expect.element(first).toHaveAttribute("aria-checked", "true");
  const output = page.getByRole("status");
  await page.getByRole("radio", { name: "0" }).click();
  await expect.element(output).toHaveText('"0"');
  await expect.element(first).toHaveAttribute("aria-checked", "false");
  await page.getByRole("radio", { name: "sms" }).click();
  await expect.element(output).toHaveText('"sms"');
  await page.getByText("Unavailable", { exact: true }).click({ force: true });
  await expect.element(output).toHaveText('"sms"');
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("0");
  await expect.element(first).toHaveAttribute("aria-checked", "true");
});

test("radio group validates once focus leaves the group", async () => {
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <RadioGroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("radio", { name: "Default" });
  await expect.element(first).toBeVisible();
  const reset = Array.from(
    container.querySelectorAll<HTMLElement>("button"),
  ).find((el) => el.textContent?.trim() === "Reset")!;
  await first.focus();
  await page.keyboard.tab();
  expect(document.activeElement).toBe(reset);
  await expect.element(page.getByRole("alert")).toHaveText("Select a method");
  expect(
    container
      .querySelector('[data-slot="radio-group"]')
      ?.getAttribute("aria-invalid"),
  ).toBe("true");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(page.getByRole("alert")).not.toBeVisible();
});
