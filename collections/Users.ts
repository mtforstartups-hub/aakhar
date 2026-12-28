import type { CollectionConfig } from "payload";
import { isAdmin, isStaffUser } from "./access";

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    tokenExpiration: 60 * 60 * 24 * 14, // 14 days
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "email", "role", "createdAt"],
  },
  access: {
    admin: ({ req: { user } }) => isStaffUser(user),
    create: ({ req: { user } }) => !user || isStaffUser(user),
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (isStaffUser(user)) return true;
      return { id: { equals: user.id } };
    },
    update: ({ req: { user } }) => {
      if (!user) return false;
      if (isStaffUser(user)) return true;
      return { id: { equals: user.id } };
    },
    delete: isAdmin,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      label: "पूरा नाव (Name)",
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "reader",
      saveToJWT: true,
      options: [
        { label: "पाठक (Reader)", value: "reader" },
        { label: "संपादक (Editor)", value: "editor" },
        { label: "प्रशासक (Admin)", value: "admin" },
      ],
      access: {
        update: ({ req: { user } }) => user?.role === "admin",
      },
    },
  ],
};
