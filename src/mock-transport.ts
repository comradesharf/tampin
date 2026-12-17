import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { UserService } from "./blocks/proto/acme/user/v1/user_service_pb";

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
      getUser({ id }) {
        if (id !== sampleLookupId) {
          throw new ConnectError("User not found", Code.NotFound);
        }
        return { user };
      },
      updateUser({ user: changes }) {
        console.log("changes", changes);
        if (changes?.id !== user.id) {
          throw new ConnectError("User not found", Code.NotFound);
        }
        user.isVerified = changes.isVerified;
        return { user };
      },
      createUser({ user }) {
        return { user };
      },
    });
  });
}
