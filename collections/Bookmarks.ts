import type { CollectionConfig } from "payload";
import { isLoggedIn, isOwnerOrStaff } from "./access";

export const Bookmarks: CollectionConfig = {
  slug: "bookmarks",
  access: {
    read: isOwnerOrStaff,
    create: isLoggedIn,
    update: isOwnerOrStaff,
    delete: isOwnerOrStaff,
  },
  fields: [
    { name: "user", type: "relationship", relationTo: "users", required: true },
    { name: "post", type: "relationship", relationTo: "posts", required: true },
  ],
};
