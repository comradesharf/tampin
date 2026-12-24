import { useAppForm } from "@/components/tampin/forms/base";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";

function CheckboxForm() {
  const form = useAppForm({ defaultValues: { accepted: false } });
  return (
    <>
      <form.AppField
        name="accepted"
        validators={{
          onBlur: ({ value }) => (!value ? "Required" : undefined),
        }}
      >
        {(field) => (
          <>
            <field.FieldLabel>Accept terms</field.FieldLabel>
            <field.Checkbox />
            <output>{String(field.state.value)}</output>
          </>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </>
  );
}

test("checkbox binds its label, boolean value, validation, and reset", async () => {
  const { container } = await render(<CheckboxForm />);
  const checkbox = page.getByRole("checkbox", { name: "Accept terms" });
  const output = page.getByRole("status");
  await expect.element(checkbox).toBeVisible();
  const checkboxEl = container.querySelector('[role="checkbox"]')!;
  expect(checkboxEl.id).toMatch(/^form-.+-input-accepted$/);
  await checkbox.focus();
  await checkbox.blur();
  await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
  await checkbox.click();
  await expect.element(output).toHaveText("true");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(output).toHaveText("false");
  await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
  await expect.element(checkbox).toHaveAttribute("aria-invalid", "false");
});
