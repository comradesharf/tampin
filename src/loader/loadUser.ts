import type { Transport } from "@connectrpc/connect";
import type { QueryClient } from "@tanstack/react-query";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { createQueryOptions } from "@connectrpc/connect-query";

export async function loadUser({
  context: { queryClient, finalTransport },
  params: { id },
}: {
  context: {
    queryClient: QueryClient;
    finalTransport: Transport;
  };
  params: {
    id: string;
  };
}) {
  await queryClient.query({
    ...createQueryOptions(
      UserService.method.getUser,
      { id },
      { transport: finalTransport },
    ),
    staleTime: "static",
  });
}
