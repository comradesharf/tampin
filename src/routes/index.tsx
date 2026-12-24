import { createFileRoute } from "@tanstack/react-router";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Terminal } from "lucide-react";
import { CodeBlockCopyButton } from "@/components/ui/code-block";

export const Route = createFileRoute("/")({ component: RouteComponent });

function RouteComponent() {
  return (
    <div className="px-2 py-10 md:px-10">
      <div className="mx-auto max-w-7xl space-y-10">
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/form"
          src="/form"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/form-dialog"
          src="/form-dialog"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/update-user-drawer"
          src="/form-drawer"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/update-user-sheet"
          src="/form-sheet"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/toggle-dialog"
          src="/toggle-dialog"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/data-table"
          src="/data-table"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/list-roles"
          src="/data-table-sorted"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/number-input-demo"
          src="/number-input"
        />
        <Preview
          command="pnpm dlx shadcn add comradesharf/tampin/formatters-demo"
          src="/formatters"
        />
      </div>
    </div>
  );
}

function Preview({ command, src }: { command: string; src: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-end">
        <Item variant="outline" size="xs" className="w-fit rounded-xl">
          <ItemMedia variant="icon">
            <Terminal />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{command}</ItemTitle>
          </ItemContent>
          <ItemActions>
            <CodeBlockCopyButton value={command} />
          </ItemActions>
        </Item>
      </div>
      <iframe
        src={src}
        className="aspect-video h-250 w-full overflow-hidden rounded-lg border bg-background md:aspect-auto md:rounded-xl"
      />
    </div>
  );
}
