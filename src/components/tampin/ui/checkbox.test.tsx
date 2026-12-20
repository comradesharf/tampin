import { useAppForm } from "@/components/tampin/forms/base";
import { afterEach, expect, test } from "@rstest/core";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

afterEach(cleanup);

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
  const view = render(<CheckboxForm />);
  const checkbox = await view.findByRole("checkbox", { name: "Accept terms" });
  expect(checkbox.id).toMatch(/^form-.+-input-accepted$/);
  fireEvent.blur(checkbox);
  await waitFor(() =>
    expect(checkbox.getAttribute("aria-invalid")).toBe("true"),
  );
  fireEvent.click(checkbox);
  await waitFor(() =>
    expect(view.getByRole("status").textContent).toBe("true"),
  );
  fireEvent.click(view.getByRole("button", { name: "Reset" }));
  await waitFor(() => {
    expect(view.getByRole("status").textContent).toBe("false");
    expect(checkbox.getAttribute("aria-checked")).toBe("false");
    expect(checkbox.getAttribute("aria-invalid")).toBe("false");
  });
});
