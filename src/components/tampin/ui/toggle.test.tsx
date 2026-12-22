import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";
import { fireEvent, render, waitFor } from "@testing-library/react";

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
  const view = render(
    <I18nProvider i18n={i18n}>
      <ToggleForm />
    </I18nProvider>,
  );
  const toggle = await view.findByRole("button", { name: "Pin" });
  const output = view.getByRole("status");
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(output.textContent).toBe("false");

  toggle.focus();
  await page.keyboard.tab();
  expect((await view.findByRole("alert")).textContent).toBe("Pin this user");
  expect(toggle.getAttribute("aria-invalid")).toBe("true");

  fireEvent.click(toggle);
  await waitFor(() => expect(output.textContent).toBe("true"));
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  toggle.focus();
  await page.keyboard.tab();
  expect(view.queryByRole("alert")).toBeNull();
  expect(toggle.getAttribute("aria-invalid")).toBe("false");

  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(output.textContent).toBe("false"));
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
});
