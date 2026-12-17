import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Users });

export function Users() {
  return null;
}
