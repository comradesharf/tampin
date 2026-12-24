import { createRoute } from "@tanstack/react-router";
import { renderWithRouter } from "@/test/router-utils";
import { Route } from "./form";
import { createRouterTransport } from "@connectrpc/connect";
import {
  ContactMethod,
  NotificationChannel,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";
import { page } from "@rstest/browser";
import { expect, test } from "@rstest/core";

test("card form validates and submits the updated deletion permission", async () => {
  const values: boolean[] = [];
  const pinnedValues: boolean[] = [];
  const contactMethods: ContactMethod[] = [];
  const notificationTopics: NotificationTopic[][] = [];
  const notificationChannels: NotificationChannel[][] = [];
  const transport = createRouterTransport((router) => {
    router.service(UserService, {
      getUser: ({ id }) => ({
        user: {
          id,
          email: "alex@example.com",
          role: Role.USER,
          contactMethod: ContactMethod.EMAIL,
          notificationTopics: [NotificationTopic.SECURITY_ALERTS],
          notificationChannels: [NotificationChannel.EMAIL],
          acceptTermsCondition: false,
          isPinned: false,
          allowDeletion: false,
        },
      }),
      updateUser: ({ user }) => {
        values.push(user!.allowDeletion);
        pinnedValues.push(user!.isPinned);
        contactMethods.push(user!.contactMethod);
        notificationTopics.push(user!.notificationTopics);
        notificationChannels.push(user!.notificationChannels);
        return { user };
      },
    });
  });
  await renderWithRouter({
    transport,
    initialLocation: "/form",
    routes: (root) => [
      createRoute({
        getParentRoute: () => root,
        path: "form",
        component: Route.options.component,
      }),
    ],
  });

  const update = page.getByRole("button", { name: "Update", exact: true });
  await update.click();
  await expect
    .element(page.getByText("Accept the terms and conditions to continue."))
    .toBeVisible();
  expect(values).toEqual([]);
  await page
    .getByRole("checkbox", { name: "I accept the terms and conditions" })
    .click();
  const toggle = page.getByRole("switch", { name: "Allow deletion" });
  await toggle.click();
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  const sms = page.getByRole("radio", { name: "SMS" });
  await sms.click();
  await expect.element(sms).toHaveAttribute("aria-checked", "true");
  const weeklyDigest = page.getByRole("checkbox", { name: "Weekly digest" });
  await weeklyDigest.click();
  await expect.element(weeklyDigest).toHaveAttribute("aria-checked", "true");
  const pushChannel = page.getByRole("button", { name: "Push" });
  await pushChannel.click();
  await expect.element(pushChannel).toHaveAttribute("aria-pressed", "true");
  const pinToggle = page.getByRole("button", { name: "Pin user" });
  await pinToggle.click();
  await expect.element(pinToggle).toHaveAttribute("aria-pressed", "true");
  await update.click();
  await expect.poll(() => values).toEqual([true]);
  await expect.poll(() => pinnedValues).toEqual([true]);
  await expect.poll(() => contactMethods).toEqual([ContactMethod.SMS]);
  await expect
    .poll(() => notificationTopics)
    .toEqual([
      [NotificationTopic.SECURITY_ALERTS, NotificationTopic.WEEKLY_DIGEST],
    ]);
  await expect
    .poll(() => notificationChannels)
    .toEqual([[NotificationChannel.EMAIL, NotificationChannel.PUSH]]);
  await toggle.click();
  await update.click();
  await expect.poll(() => values).toEqual([true, false]);
});
