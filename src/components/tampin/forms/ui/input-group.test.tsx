import { useAppForm } from "@/components/tampin/forms/base";
import { page } from "@rstest/browser";
import { render } from "@rstest/browser-react";
import { expect, test } from "@rstest/core";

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
    const { container } = await render(<GroupForm multiline={multiline} />);
    const input = page.getByRole("textbox", { name: "Text" });
    await expect.element(input).toBeVisible();
    const inputEl = container.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >('[data-slot="input-group-control"]')!;
    expect(inputEl.value).toBe("Initial");
    expect(inputEl.getAttribute("name")).toBe("text");
    expect(inputEl.id).toMatch(/^form-.+-input-text$/);
    expect(inputEl.getAttribute("data-slot")).toBe("input-group-control");
    expect(inputEl.getAttribute("aria-invalid")).toBe("false");

    await input.fill("Edited");
    await expect.element(page.getByRole("status")).toHaveText("Edited");
    await input.fill("");
    await input.blur();
    await expect.element(input).toHaveAttribute("aria-invalid", "true");

    await page.getByRole("button", { name: "Reset" }).click();
    await expect.element(input).toHaveValue("Initial");
    await expect.element(input).toHaveAttribute("aria-invalid", "false");
  },
);
