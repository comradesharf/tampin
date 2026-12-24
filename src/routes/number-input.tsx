import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { Trans, useLingui } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  InputGroupNumberInput,
  NumberInput,
} from "@/components/tampin/ui/number-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

export const Route = createFileRoute("/number-input")({
  component: RouteComponent,
});

type DemoLocale = "en-US" | "de-DE" | "en-IN" | "ms-MY";

const LOCALE_ITEMS: Array<{ value: DemoLocale; label: string }> = [
  { value: "en-US", label: "en-US" },
  { value: "de-DE", label: "de-DE" },
  { value: "en-IN", label: "en-IN" },
  { value: "ms-MY", label: "ms-MY" },
];

function RouteComponent() {
  const { t } = useLingui();
  const [locale, setLocale] = useState<DemoLocale>("en-US");
  const [quantity, setQuantity] = useState<number | undefined>(10);
  const [weight, setWeight] = useState<number | undefined>(1234.5);
  const [price, setPrice] = useState<number | undefined>(1234.5);
  const [minorUnits, setMinorUnits] = useState<bigint | undefined>(12345n);

  const scopedI18n = useMemo(
    () => setupI18n({ locale, messages: { [locale]: {} } }),
    [locale],
  );

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2 py-6">
      <Card className="w-full max-w-2xl">
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <Trans>Number Input</Trans>
            </CardTitle>
            <CardDescription>
              <Trans>
                Standalone locale-aware number and bigint inputs with stepping,
                clamping, minor-unit scaling, and input group support.
              </Trans>
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="number-input-locale">
              <Trans>Locale</Trans>
            </Label>
            <Select
              items={LOCALE_ITEMS}
              value={locale}
              onValueChange={(next) => {
                if (next) setLocale(next as DemoLocale);
              }}
            >
              <SelectTrigger id="number-input-locale" className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCALE_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="demo-quantity">
                <Trans>Quantity</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput
                  id="demo-quantity"
                  value={quantity}
                  onValueChange={setQuantity}
                  min={0}
                  max={100}
                  step={1}
                  smallStep={0.1}
                  largeStep={10}
                />
              </I18nProvider>
              <FieldDescription>
                <Trans>
                  Value:{" "}
                  <output htmlFor="demo-quantity" className="tabular-nums">
                    {quantity === undefined ? "—" : String(quantity)}
                  </output>
                </Trans>
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="demo-weight">
                <Trans>Weight (grouped)</Trans>
              </FieldLabel>
              <InputGroup>
                <I18nProvider i18n={scopedI18n}>
                  <InputGroupNumberInput
                    id="demo-weight"
                    value={weight}
                    onValueChange={setWeight}
                    min={0}
                    step={0.5}
                  />
                </I18nProvider>
                <InputGroupAddon align="inline-end">
                  <InputGroupText>
                    <Trans>kg</Trans>
                  </InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                <Trans>
                  Value:{" "}
                  <output htmlFor="demo-weight" className="tabular-nums">
                    {weight === undefined ? "—" : String(weight)}
                  </output>
                </Trans>
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="demo-price">
                <Trans>Price (currency number)</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput
                  id="demo-price"
                  value={price}
                  onValueChange={setPrice}
                  min={0}
                  step={1}
                  formatOptions={{ style: "currency", currency: "USD" }}
                />
              </I18nProvider>
              <FieldDescription>
                <Trans>
                  Focus to edit unformatted. Value:{" "}
                  <output htmlFor="demo-price" className="tabular-nums">
                    {price === undefined ? "—" : String(price)}
                  </output>
                </Trans>
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="demo-minor-units">
                <Trans>Amount (bigint minor units)</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput
                  id="demo-minor-units"
                  type="bigint"
                  value={minorUnits}
                  onValueChange={setMinorUnits}
                  step={50n}
                  formatOptions={{ style: "currency", currency: "USD" }}
                />
              </I18nProvider>
              <FieldDescription>
                <Trans>
                  Raw bigint:{" "}
                  <output htmlFor="demo-minor-units" className="tabular-nums">
                    {minorUnits === undefined ? "—" : `${minorUnits}n`}
                  </output>
                </Trans>
              </FieldDescription>
            </Field>
          </div>

          <Separator />

          <div className="grid gap-4 md:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="demo-disabled">
                <Trans>Disabled</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput id="demo-disabled" defaultValue={42} disabled />
              </I18nProvider>
            </Field>

            <Field>
              <FieldLabel htmlFor="demo-readonly">
                <Trans>Read-only</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput id="demo-readonly" defaultValue={99} readOnly />
              </I18nProvider>
            </Field>

            <Field>
              <FieldLabel htmlFor="demo-invalid">
                <Trans>Invalid</Trans>
              </FieldLabel>
              <I18nProvider i18n={scopedI18n}>
                <NumberInput
                  id="demo-invalid"
                  defaultValue={-5}
                  min={0}
                  aria-invalid
                  placeholder={t`Enter a number`}
                />
              </I18nProvider>
            </Field>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
