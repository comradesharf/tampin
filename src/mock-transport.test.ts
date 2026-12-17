import { Code, createClient } from "@connectrpc/connect";
import { expect, test } from "@rstest/core";
import { UserService } from "./blocks/proto/acme/user/v1/user_service_pb";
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

test("verification updates stay local to each transport", async () => {
  const client = createClient(UserService, createMockTransport());
  const lookup = { id: sampleLookupId };
  const { user } = await client.getUser(lookup);
  await client.updateUser({ user: { id: user?.id, isVerified: true } });
  expect((await client.getUser(lookup)).user?.isVerified).toBe(true);

  const other = createClient(UserService, createMockTransport());
  expect((await other.getUser(lookup)).user?.isVerified).toBe(false);
});
