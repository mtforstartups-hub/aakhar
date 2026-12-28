import type { CollectionConfig } from "payload";
import { isStaff } from "./access";

export const Subscribers: CollectionConfig = {
  slug: "subscribers",
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "createdAt"],
  },
  access: {
    read: isStaff,
    create: () => true,
    update: isStaff,
    delete: isStaff,
  },
  fields: [
    { name: "email", type: "email", required: true, unique: true },
    { name: "name", type: "text" },
  ],
};
