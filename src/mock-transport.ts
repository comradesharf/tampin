import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import {
  ContactMethod,
  NotificationChannel,
  NotificationTopic,
  Role,
} from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";

export const sampleLookupId = "user_00000000000000000000000000";

const mockUsers = Array.from({ length: 25 }, (_, index) => {
  const firstNames = [
    "Alex",
    "Maya",
    "Liam",
    "Sofia",
    "Noah",
    "Priya",
    "Ethan",
    "Hana",
    "Lucas",
    "Amir",
  ];
  const lastNames = [
    "Lee",
    "Patel",
    "Tan",
    "Kim",
    "Garcia",
    "Wong",
    "Smith",
    "Sato",
    "Chen",
    "Ramos",
  ];
  const firstName = firstNames[index % firstNames.length];
  const lastName = lastNames[Math.floor(index / 2) % lastNames.length];
  const suffix = String(index).padStart(26, "0");

  return {
    id: index === 0 ? sampleLookupId : `user_${suffix}`,
    firstName,
    lastName,
    email:
      index === 0
        ? "alex@example.com"
        : `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@example.com`,
    role: index % 4 === 0 ? Role.ADMIN : Role.USER,
    contactMethod: index % 2 === 0 ? ContactMethod.EMAIL : ContactMethod.SMS,
    notificationTopics: [NotificationTopic.SECURITY_ALERTS],
    notificationChannels: [NotificationChannel.EMAIL],
    isVerified: index % 3 !== 0,
    isPinned: index % 5 === 0,
    allowDeletion: false,
    acceptTermsCondition: true,
    savingsAmount: index === 0 ? 0 : (index + 1) * 125.5,
    description:
      index === 0
        ? "This is a description."
        : `Sample user account #${index + 1}.`,
  };
});

function matchesFilter(
  candidate: (typeof mockUsers)[number],
  filter: string,
): boolean {
  const trimmed = filter.trim();
  if (!trimmed) {
    return true;
  }

  return trimmed.split(/\s+AND\s+/i).every((clause) => {
    const normalized = clause.trim();
    if (/^role\s*=\s*ROLE_ADMIN$/i.test(normalized)) {
      return candidate.role === Role.ADMIN;
    }
    if (/^role\s*=\s*ROLE_USER$/i.test(normalized)) {
      return candidate.role === Role.USER;
    }
    if (/^is_verified\s*=\s*true$/i.test(normalized)) {
      return candidate.isVerified;
    }
    if (/^is_verified\s*=\s*false$/i.test(normalized)) {
      return !candidate.isVerified;
    }
    return true;
  });
}

function compareByOrder(
  a: (typeof mockUsers)[number],
  b: (typeof mockUsers)[number],
  orderBy: string,
): number {
  const trimmed = orderBy.trim();
  const isDesc = trimmed.endsWith(" desc");
  const field = isDesc ? trimmed.slice(0, -" desc".length) : trimmed;
  const direction = isDesc ? -1 : 1;

  let result = 0;
  switch (field) {
    case "first_name":
      result = a.firstName.localeCompare(b.firstName);
      break;
    case "email":
      result = a.email.localeCompare(b.email);
      break;
    case "role":
      result = a.role - b.role;
      break;
    case "is_verified":
      result = Number(a.isVerified) - Number(b.isVerified);
      break;
    case "savings_amount":
      result = a.savingsAmount - b.savingsAmount;
      break;
    default:
      break;
  }

  if (result !== 0) {
    return result * direction;
  }

  return a.email.localeCompare(b.email) || a.id.localeCompare(b.id);
}

const mockRoles = [
  {
    role: Role.ADMIN,
    name: "Admin",
    description: "Full access to manage users and settings.",
    userCount: mockUsers.filter((item) => item.role === Role.ADMIN).length,
  },
  {
    role: Role.USER,
    name: "User",
    description: "Standard access to view and update own profile.",
    userCount: mockUsers.filter((item) => item.role === Role.USER).length,
  },
];

function compareRolesByOrder(
  a: (typeof mockRoles)[number],
  b: (typeof mockRoles)[number],
  orderBy: string,
): number {
  const trimmed = orderBy.trim();
  const isDesc = trimmed.endsWith(" desc");
  const field = isDesc ? trimmed.slice(0, -" desc".length) : trimmed;
  const direction = isDesc ? -1 : 1;

  let result = 0;
  switch (field) {
    case "name":
      result = a.name.localeCompare(b.name);
      break;
    case "role":
      result = a.role - b.role;
      break;
    case "user_count":
      result = a.userCount - b.userCount;
      break;
    default:
      break;
  }

  if (result !== 0) {
    return result * direction;
  }

  return a.role - b.role;
}

export function createMockTransport() {
  const user = {
    id: sampleLookupId,
    firstName: "Alex",
    lastName: "Lee",
    email: "alex@example.com",
    role: Role.USER,
    contactMethod: ContactMethod.EMAIL,
    notificationTopics: [NotificationTopic.SECURITY_ALERTS],
    notificationChannels: [NotificationChannel.EMAIL],
    isVerified: false,
    isPinned: false,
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
      async listUsers({ pageSize, pageToken, filter, orderBy }) {
        await new Promise((resolve) => setTimeout(resolve, 500));

        const limit = pageSize > 0 ? pageSize : 5;
        const offset = pageToken ? Number.parseInt(pageToken, 10) || 0 : 0;

        const filtered = mockUsers
          .filter((item) => matchesFilter(item, filter))
          .sort((a, b) => compareByOrder(a, b, orderBy));

        const users = filtered.slice(offset, offset + limit);
        const nextOffset = offset + limit;
        const nextPageToken =
          nextOffset < filtered.length ? String(nextOffset) : "";

        return { users, nextPageToken };
      },
      async listRoles({ orderBy }) {
        await new Promise((resolve) => setTimeout(resolve, 300));

        const roles = [...mockRoles].sort((a, b) =>
          compareRolesByOrder(a, b, orderBy),
        );

        return { roles };
      },
      async updateUser({ user: changes }) {
        await new Promise((resolve) => setTimeout(resolve, 5000));

        if (changes?.id !== user.id) {
          throw new ConnectError("User not found", Code.NotFound);
        }
        user.isVerified = changes.isVerified;
        if (changes.isPinned !== undefined) {
          user.isPinned = changes.isPinned;
        }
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
        if (changes.notificationChannels !== undefined) {
          user.notificationChannels = changes.notificationChannels;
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
