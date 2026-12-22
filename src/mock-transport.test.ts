import { Code, createClient } from "@connectrpc/connect";
import { expect, test } from "@rstest/core";
import {
  ContactMethod,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { createMockTransport, sampleLookupId } from "./mock-transport";

test("mock service looks up the sample user and echoes creations", async () => {
  const client = createClient(UserService, createMockTransport());
  const result = await client.getUser({
    id: "user_00000000000000000000000000",
  });
  expect(result.user?.email).toBe("alex@example.com");
  await expect(
    client.getUser({ id: "user_00000000000000000000000001" }),
  ).rejects.toMatchObject({ code: Code.NotFound });

  const user = {
    id: "ef9323a7-e81b-47ae-96c8-f73dd5372708",
    email: "new@example.com",
  };
  expect((await client.createUser({ user })).user).toMatchObject(user);
});

test("verification, deletion permission, role, and savings updates stay local to each transport", async () => {
  const client = createClient(UserService, createMockTransport());
  const lookup = { id: sampleLookupId };
  const { user } = await client.getUser(lookup);
  expect(user?.role).toBe(Role.USER);
  expect(user?.contactMethod).toBe(ContactMethod.EMAIL);
  expect(user?.notificationTopics).toEqual([NotificationTopic.SECURITY_ALERTS]);
  await client.updateUser({
    user: {
      id: user?.id,
      role: Role.ADMIN,
      contactMethod: ContactMethod.SMS,
      notificationTopics: [
        NotificationTopic.PRODUCT_UPDATES,
        NotificationTopic.WEEKLY_DIGEST,
      ],
      isVerified: true,
      allowDeletion: true,
      savingsAmount: 1234.56,
    },
  });
  const updated = (await client.getUser(lookup)).user;
  expect(updated?.role).toBe(Role.ADMIN);
  expect(updated?.contactMethod).toBe(ContactMethod.SMS);
  expect(updated?.notificationTopics).toEqual([
    NotificationTopic.PRODUCT_UPDATES,
    NotificationTopic.WEEKLY_DIGEST,
  ]);
  expect(updated?.isVerified).toBe(true);
  expect(updated?.allowDeletion).toBe(true);
  await client.updateUser({
    user: { id: sampleLookupId, allowDeletion: false },
  });
  expect((await client.getUser(lookup)).user?.allowDeletion).toBe(false);
  expect(updated?.savingsAmount).toBe(1234.56);

  const other = createClient(UserService, createMockTransport());
  const original = (await other.getUser(lookup)).user;
  expect(original?.role).toBe(Role.USER);
  expect(original?.contactMethod).toBe(ContactMethod.EMAIL);
  expect(original?.notificationTopics).toEqual([
    NotificationTopic.SECURITY_ALERTS,
  ]);
  expect(original?.isVerified).toBe(false);
  expect(original?.allowDeletion).toBe(false);
  expect(original?.savingsAmount).toBe(0);
});
