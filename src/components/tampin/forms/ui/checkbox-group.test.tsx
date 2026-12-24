import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { useAppForm } from "@/components/tampin/forms/base";
import { expect, test } from "@rstest/core";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function GroupForm() {
  const form = useAppForm({
    defaultValues: { roles: [0] as (number | string)[] },
  });
  return (
    <form.AppForm>
      <form.AppField
        name="roles"
        validators={{
          onBlur: ({ value }) =>
            value.length ? undefined : { message: "Select a role" },
        }}
      >
        {(field) => (
          <>
            <form.FieldSet>
              <form.FieldLegend id="roles-label">Roles</form.FieldLegend>
              <field.CheckboxGroup aria-labelledby="roles-label">
                <field.Field orientation="horizontal">
                  <field.CheckboxGroupItem value={0} />
                  <field.CheckboxGroupLabel value={0}>
                    Default
                  </field.CheckboxGroupLabel>
                </field.Field>
                {["0", "admin"].map((role) => (
                  <field.Field key={role} orientation="horizontal">
                    <field.CheckboxGroupItem value={role} />
                    <field.CheckboxGroupLabel value={role}>
                      {role}
                    </field.CheckboxGroupLabel>
                  </field.Field>
                ))}
                <field.Field orientation="horizontal">
                  <field.CheckboxGroupItem value={2} disabled />
                  <field.CheckboxGroupLabel value={2}>
                    Unavailable
                  </field.CheckboxGroupLabel>
                </field.Field>
              </field.CheckboxGroup>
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

test("group preserves typed values, shadcn spacing, disabled options and reset", async () => {
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <GroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("checkbox", { name: "Default" });
  await expect.element(first).toBeVisible();
  const group = container.querySelector('[data-slot="checkbox-group"]')!;
  expect(group.parentElement?.dataset.slot).toBe("field-set");
  expect(getComputedStyle(group).gap).toBe("12px");
  expect(getComputedStyle(group.parentElement!).gap).toBe("12px");
  await expect.element(first).toHaveAttribute("aria-checked", "true");
  const output = page.getByRole("status");
  await page.getByText("0", { exact: true }).click();
  await expect.element(output).toHaveText('[0,"0"]');
  await page.getByText("admin", { exact: true }).click();
  await expect.element(output).toHaveText('[0,"0","admin"]');
  await page.getByText("Unavailable", { exact: true }).click({ force: true });
  await first.click();
  await expect.element(output).toHaveText('["0","admin"]');
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("[0]");
  await expect.element(first).toHaveAttribute("aria-checked", "true");
});

test("group validates once focus leaves all items", async () => {
  const { container } = await render(
    <I18nProvider i18n={i18n}>
      <GroupForm />
    </I18nProvider>,
  );
  const first = page.getByRole("checkbox", { name: "Default" });
  await expect.element(first).toBeVisible();
  const checkboxes =
    container.querySelectorAll<HTMLElement>('[role="checkbox"]');
  const reset = Array.from(
    container.querySelectorAll<HTMLElement>("button"),
  ).find((el) => el.textContent?.trim() === "Reset")!;
  await first.focus();
  await page.keyboard.press("Space");
  await page.keyboard.tab();
  expect(document.activeElement).toBe(checkboxes[1]);
  await expect.element(page.getByRole("alert")).not.toBeVisible();
  await page.keyboard.tab();
  await page.keyboard.tab();
  expect(document.activeElement).toBe(reset);
  await expect.element(page.getByRole("alert")).toHaveText("Select a role");
  expect(
    container
      .querySelector('[data-slot="checkbox-group"]')
      ?.getAttribute("aria-invalid"),
  ).toBe("true");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(page.getByRole("alert")).not.toBeVisible();
});
