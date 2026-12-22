import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";
import { fireEvent, render, waitFor } from "@testing-library/react";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function MultiToggleGroupForm() {
  const form = useAppForm({
    defaultValues: { channels: [0] as (number | string)[] },
  });
  return (
    <form.AppForm>
      <form.AppField
        name="channels"
        validators={{
          onBlur: ({ value }) =>
            value.length ? undefined : { message: "Select a channel" },
        }}
      >
        {(field) => (
          <>
            <form.FieldSet>
              <form.FieldLegend id="channels-label">Channels</form.FieldLegend>
              <field.ToggleGroup
                multiple
                variant="outline"
                aria-labelledby="channels-label"
              >
                <field.ToggleGroupItem value={0}>Default</field.ToggleGroupItem>
                <field.ToggleGroupItem value="0">0</field.ToggleGroupItem>
                <field.ToggleGroupItem value="push">Push</field.ToggleGroupItem>
                <field.ToggleGroupItem value={2} disabled>
                  Unavailable
                </field.ToggleGroupItem>
              </field.ToggleGroup>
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

function SingleToggleGroupForm() {
  const form = useAppForm({
    defaultValues: { alignment: 1 as number | string | null },
  });
  return (
    <form.AppForm>
      <form.AppField name="alignment">
        {(field) => (
          <>
            <field.ToggleGroup variant="outline" aria-label="Alignment">
              <field.ToggleGroupItem value={1}>Left</field.ToggleGroupItem>
              <field.ToggleGroupItem value="1">One</field.ToggleGroupItem>
              <field.ToggleGroupItem value={2}>Right</field.ToggleGroupItem>
            </field.ToggleGroup>
            <output>{JSON.stringify(field.state.value)}</output>
          </>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </form.AppForm>
  );
}

test("multiple toggle group preserves typed values, disabled options, and reset", async () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <MultiToggleGroupForm />
    </I18nProvider>,
  );
  const first = await view.findByRole("button", { name: "Default" });
  expect(first.getAttribute("aria-pressed")).toBe("true");
  const output = view.getByRole("status");

  fireEvent.click(view.getByRole("button", { name: "0" }));
  await waitFor(() => expect(output.textContent).toBe('[0,"0"]'));
  fireEvent.click(view.getByRole("button", { name: "Push" }));
  await waitFor(() => expect(output.textContent).toBe('[0,"0","push"]'));
  fireEvent.click(view.getByRole("button", { name: "Unavailable" }));
  fireEvent.click(first);
  await waitFor(() => expect(output.textContent).toBe('["0","push"]'));

  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(output.textContent).toBe("[0]"));
  expect(first.getAttribute("aria-pressed")).toBe("true");
});

test("multiple toggle group validates once focus leaves the group", async () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <MultiToggleGroupForm />
    </I18nProvider>,
  );
  const first = await view.findByRole("button", { name: "Default" });
  first.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  expect(document.activeElement).toBe(view.getByRole("button", { name: "0" }));
  expect(view.queryByRole("alert")).toBeNull();

  await page.keyboard.tab();
  expect(document.activeElement).toBe(view.getByText("Reset"));
  expect((await view.findByRole("alert")).textContent).toBe("Select a channel");
  expect(
    first.closest('[data-slot="toggle-group"]')?.getAttribute("aria-invalid"),
  ).toBe("true");

  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(view.queryByRole("alert")).toBeNull());
});

test("single toggle group selects, deselects to null, and preserves typed values", async () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <SingleToggleGroupForm />
    </I18nProvider>,
  );
  const left = await view.findByRole("button", { name: "Left" });
  const one = view.getByRole("button", { name: "One" });
  const output = view.getByRole("status");

  expect(left.getAttribute("aria-pressed")).toBe("true");
  expect(output.textContent).toBe("1");

  fireEvent.click(one);
  await waitFor(() => expect(output.textContent).toBe('"1"'));
  expect(left.getAttribute("aria-pressed")).toBe("false");
  expect(one.getAttribute("aria-pressed")).toBe("true");

  fireEvent.click(one);
  await waitFor(() => expect(output.textContent).toBe("null"));
  expect(one.getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(view.getByText("Reset"));
  await waitFor(() => expect(output.textContent).toBe("1"));
  expect(left.getAttribute("aria-pressed")).toBe("true");
});
