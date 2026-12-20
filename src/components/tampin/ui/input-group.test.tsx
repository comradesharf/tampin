import { useAppForm } from "@/components/tampin/forms/base";
import { afterEach, expect, test } from "@rstest/core";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

afterEach(cleanup);

function GroupForm({ multiline }: { multiline: boolean }) {
  const form = useAppForm({ defaultValues: { text: "Initial" } });
  return (
    <>
      <form.AppField
        name="text"
        validators={{ onBlur: ({ value }) => (value ? undefined : "Required") }}
      >
        {(field) => (
          <>
            <field.InputGroup>
              {multiline ? (
                <field.InputGroupTextarea aria-label="Text" />
              ) : (
                <field.InputGroupInput aria-label="Text" />
              )}
              <field.InputGroupAddon>Addon</field.InputGroupAddon>
            </field.InputGroup>
            <output>{field.state.value}</output>
          </>
        )}
      </form.AppField>
      <button onClick={() => form.reset()}>Reset</button>
    </>
  );
}

test.each([false, true])(
  "group control binds field state (multiline: %s)",
  async (multiline) => {
    const view = render(<GroupForm multiline={multiline} />);
    const input = await view.findByRole("textbox", { name: "Text" });
    expect((input as HTMLInputElement).value).toBe("Initial");
    expect(input.getAttribute("name")).toBe("text");
    expect(input.id).toMatch(/^form-.+-input-text$/);
    expect(input.getAttribute("data-slot")).toBe("input-group-control");
    expect(input.getAttribute("aria-invalid")).toBe("false");

    fireEvent.change(input, { target: { value: "Edited" } });
    await waitFor(() =>
      expect(view.getByRole("status").textContent).toBe("Edited"),
    );
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);
    await waitFor(() =>
      expect(input.getAttribute("aria-invalid")).toBe("true"),
    );

    fireEvent.click(view.getByRole("button", { name: "Reset" }));
    await waitFor(() => {
      expect((input as HTMLInputElement).value).toBe("Initial");
      expect(input.getAttribute("aria-invalid")).toBe("false");
    });
  },
);
