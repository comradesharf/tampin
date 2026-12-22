import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";
import { fireEvent, render, waitFor } from "@testing-library/react";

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
  const view = render(
    <I18nProvider i18n={i18n}>
      <RadioGroupForm />
    </I18nProvider>,
  );
  const first = await view.findByRole("radio", { name: "Default" });
  const group = first.closest('[data-slot="radio-group"]')!;
  expect(group.parentElement?.dataset.slot).toBe("field-set");
  expect(getComputedStyle(group).gap).toBe("12px");
  expect(getComputedStyle(group.parentElement!).gap).toBe("12px");
  expect(first.getAttribute("aria-checked")).toBe("true");
  const output = view.getByRole("status");
  fireEvent.click(view.getByRole("radio", { name: "0" }));
  await waitFor(() => expect(output.textContent).toBe('"0"'));
  expect(first.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(view.getByRole("radio", { name: "sms" }));
  await waitFor(() => expect(output.textContent).toBe('"sms"'));
  fireEvent.click(view.getByText("Unavailable"));
  await waitFor(() => expect(output.textContent).toBe('"sms"'));
  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(output.textContent).toBe("0"));
  expect(first.getAttribute("aria-checked")).toBe("true");
});

test("radio group validates once focus leaves the group", async () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <RadioGroupForm />
    </I18nProvider>,
  );
  const first = await view.findByRole("radio", { name: "Default" });
  first.focus();
  await page.keyboard.tab();
  expect(document.activeElement).toBe(view.getByText("Reset"));
  expect((await view.findByRole("alert")).textContent).toBe("Select a method");
  expect(
    first.closest('[data-slot="radio-group"]')?.getAttribute("aria-invalid"),
  ).toBe("true");
  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(view.queryByRole("alert")).toBeNull());
});
