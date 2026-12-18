import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { UserService } from "@/blocks/proto/acme/user/v1/user_service_pb";

export const sampleLookupId = "user_00000000000000000000000000";

export function createMockTransport() {
  const user = {
    id: sampleLookupId,
    firstName: "Alex",
    lastName: "Lee",
    email: "alex@example.com",
    isVerified: false,
  };

  return createRouterTransport((router) => {
    router.service(UserService, {
      async getUser({ id }) {
        if (id !== sampleLookupId) {
          throw new ConnectError("User not found", Code.NotFound);
        }
        return { user };
      },
      async updateUser({ user: changes }) {
        await new Promise((resolve) => setTimeout(resolve, 5000));

        if (changes?.id !== user.id) {
          throw new ConnectError("User not found", Code.NotFound);
        }
        user.isVerified = changes.isVerified;
        return { user };
      },
      async createUser({ user }) {
        await new Promise((resolve) => setTimeout(resolve, 5000));

        return { user };
      },
    });
  });
}
