import { useAppForm } from "@/components/tampin/forms/base";
import { afterEach, expect, test } from "@rstest/core";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

afterEach(cleanup);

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
  const view = render(<SelectForm />);
  const trigger = await view.findByRole("combobox", { name: "Role" });
  expect(trigger.id).toMatch(/^form-.+-input-role$/);
  expect(trigger.textContent).toContain("viewer");
  expect(trigger.getAttribute("aria-invalid")).toBe("false");
  expect(view.container.querySelector('[name="role"]')).not.toBeNull();
  fireEvent.click(trigger);
  fireEvent.click(await view.findByRole("option", { name: "editor" }));
  await waitFor(() =>
    expect(view.getByRole("status").textContent).toBe("editor"),
  );
  fireEvent.blur(trigger);
  await waitFor(() =>
    expect(trigger.getAttribute("aria-invalid")).toBe("true"),
  );
  fireEvent.click(view.getByRole("button", { name: "Reset" }));
  await waitFor(() => {
    expect(trigger.textContent).toContain("viewer");
    expect(trigger.getAttribute("aria-invalid")).toBe("false");
  });
});
