import path from "node:path";
import type { CollectionConfig } from "payload";
import { isStaff, publicRead } from "./access";

export const Media: CollectionConfig = {
  slug: "media",
  admin: {
    useAsTitle: "alt",
  },
  access: {
    read: publicRead,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  upload: {
    staticDir: path.resolve(process.cwd(), "storage/media"),
    mimeTypes: ["image/*"],
    imageSizes: [
      { name: "thumbnail", width: 480, height: 320, crop: "center" },
      { name: "card", width: 960, height: 600, crop: "center" },
    ],
    adminThumbnail: "thumbnail",
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      label: "विवरण (Alt Text)",
    },
  ],
};
