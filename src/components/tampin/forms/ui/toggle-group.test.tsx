import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";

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
  await render(
    <I18nProvider i18n={i18n}>
      <MultiToggleGroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("button", { name: "Default" });
  await expect.element(first).toHaveAttribute("aria-pressed", "true");
  const output = page.getByRole("status");

  await page.getByRole("button", { name: "0" }).click();
  await expect.element(output).toHaveText('[0,"0"]');
  await page.getByRole("button", { name: "Push" }).click();
  await expect.element(output).toHaveText('[0,"0","push"]');
  await page
    .getByRole("button", { name: "Unavailable" })
    .click({ force: true });
  await first.click();
  await expect.element(output).toHaveText('["0","push"]');

  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("[0]");
  await expect.element(first).toHaveAttribute("aria-pressed", "true");
});

test("multiple toggle group validates once focus leaves the group", async () => {
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <MultiToggleGroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("button", { name: "Default" });
  await expect.element(first).toBeVisible();
  const group = container.querySelector('[data-slot="toggle-group"]')!;
  const items = group.querySelectorAll<HTMLElement>("button");
  const reset = Array.from(
    container.querySelectorAll<HTMLElement>("button"),
  ).find((el) => el.textContent?.trim() === "Reset")!;
  await first.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  expect(document.activeElement).toBe(items[1]);
  await expect.element(page.getByRole("alert")).not.toBeVisible();

  await page.keyboard.tab();
  expect(document.activeElement).toBe(reset);
  await expect.element(page.getByRole("alert")).toHaveText("Select a channel");
  expect(group.getAttribute("aria-invalid")).toBe("true");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(page.getByRole("alert")).not.toBeVisible();
});

test("single toggle group selects, deselects to null, and preserves typed values", async () => {
  await render(
    <I18nProvider i18n={i18n}>
      <SingleToggleGroupForm />
    </I18nProvider>,
  );
  const left = page.getByRole("button", { name: "Left" });
  const one = page.getByRole("button", { name: "One" });
  const output = page.getByRole("status");

  await expect.element(left).toHaveAttribute("aria-pressed", "true");
  await expect.element(output).toHaveText("1");

  await one.click();
  await expect.element(output).toHaveText('"1"');
  await expect.element(left).toHaveAttribute("aria-pressed", "false");
  await expect.element(one).toHaveAttribute("aria-pressed", "true");

  await one.click();
  await expect.element(output).toHaveText("null");
  await expect.element(one).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("1");
  await expect.element(left).toHaveAttribute("aria-pressed", "true");
});
