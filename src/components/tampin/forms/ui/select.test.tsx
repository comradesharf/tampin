import { useAppForm } from "@/components/tampin/forms/base";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";

function SelectForm() {
  const form = useAppForm({ defaultValues: { role: "viewer" } });
  return (
    <>
      <form.AppField
        name="role"
        validators={{
          onBlur: ({ value }) =>
            value === "editor" ? "Unavailable" : undefined,
        }}
      >
        {(field) => (
          <>
            <field.FieldLabel>Role</field.FieldLabel>
            <field.Select items={["viewer", "editor"]}>
              <field.SelectTrigger>
                <field.SelectValue />
              </field.SelectTrigger>
              <field.SelectContent>
                <field.SelectItem value="viewer">viewer</field.SelectItem>
                <field.SelectItem value="editor">editor</field.SelectItem>
              </field.SelectContent>
            </field.Select>
            <output>{field.state.value}</output>
          </>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </>
  );
}

test("select binds field value, label, validation, and reset", async () => {
  const { container } = await render(<SelectForm />);
  const trigger = page.getByRole("combobox", { name: "Role" });
  await expect.element(trigger).toBeVisible();
  const triggerEl = container.querySelector('[role="combobox"]')!;
  expect(triggerEl.id).toMatch(/^form-.+-input-role$/);
  expect(triggerEl.textContent).toContain("viewer");
  expect(triggerEl.getAttribute("aria-invalid")).toBe("false");
  expect(container.querySelector('[name="role"]')).not.toBeNull();
  await trigger.click();
  await page.getByRole("option", { name: "editor" }).click();
  await expect.element(page.getByRole("status")).toHaveText("editor");
  await trigger.focus();
  await trigger.blur();
  await expect.element(trigger).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(trigger).toContainText("viewer");
  await expect.element(trigger).toHaveAttribute("aria-invalid", "false");
});
