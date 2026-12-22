import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import {
  ContactMethod,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";

export const sampleLookupId = "user_00000000000000000000000000";

export function createMockTransport() {
  const user = {
    id: sampleLookupId,
    firstName: "Alex",
    lastName: "Lee",
    email: "alex@example.com",
    role: Role.USER,
    contactMethod: ContactMethod.EMAIL,
    notificationTopics: [NotificationTopic.SECURITY_ALERTS],
    isVerified: false,
    allowDeletion: false,
    acceptTermsCondition: false,
    savingsAmount: 0,
    description: "This is a description.",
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
        if (changes.allowDeletion !== undefined) {
          user.allowDeletion = changes.allowDeletion;
        }
        if (changes.acceptTermsCondition !== undefined) {
          user.acceptTermsCondition = changes.acceptTermsCondition;
        }
        if (changes.role !== undefined && changes.role !== Role.UNSPECIFIED) {
          user.role = changes.role;
        }
        if (
          changes.contactMethod !== undefined &&
          changes.contactMethod !== ContactMethod.UNSPECIFIED
        ) {
          user.contactMethod = changes.contactMethod;
        }
        if (changes.notificationTopics !== undefined) {
          user.notificationTopics = changes.notificationTopics;
        }
        if (changes.savingsAmount !== undefined) {
          user.savingsAmount = changes.savingsAmount;
        }
        return { user };
      },
      async createUser({ user }) {
        await new Promise((resolve) => setTimeout(resolve, 5000));

        return { user };
      },
    });
  });
}
