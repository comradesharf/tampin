import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function ToggleForm() {
  const form = useAppForm({
    defaultValues: { isPinned: false },
  });
  return (
    <form.AppForm>
      <form.AppField
        name="isPinned"
        validators={{
          onBlur: ({ value }) =>
            value ? undefined : { message: "Pin this user" },
        }}
      >
        {(field) => (
          <field.Field orientation="horizontal">
            <field.Toggle variant="outline">Pin</field.Toggle>
            <field.FieldError />
            <output>{String(field.state.value)}</output>
          </field.Field>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </form.AppForm>
  );
}

test("toggle updates boolean state, validates on blur, and resets", async () => {
  await render(
    <I18nProvider i18n={i18n}>
      <ToggleForm />
    </I18nProvider>,
  );
  const toggle = page.getByRole("button", { name: "Pin" });
  const output = page.getByRole("status");
  await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
  await expect.element(output).toHaveText("false");

  await toggle.focus();
  await page.keyboard.tab();
  await expect.element(page.getByRole("alert")).toHaveText("Pin this user");
  await expect.element(toggle).toHaveAttribute("aria-invalid", "true");

  await toggle.click();
  await expect.element(output).toHaveText("true");
  await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.focus();
  await page.keyboard.tab();
  await expect.element(page.getByRole("alert")).not.toBeVisible();
  await expect.element(toggle).toHaveAttribute("aria-invalid", "false");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("false");
  await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
});
