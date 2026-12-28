import type { CollectionConfig } from "payload";
import { isStaff, publicRead } from "./access";
import { slugify } from "../lib/utils";

export const Authors: CollectionConfig = {
  slug: "authors",
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "location", "isEditorialBoard", "slug"],
  },
  access: {
    read: publicRead,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.name) {
          data.slug = slugify(String(data.nameEn || data.name), "author");
        }
        return data;
      },
    ],
  },
  fields: [
    { name: "name", type: "text", required: true, label: "रचनाकार के नाव (Devanagari)" },
    { name: "nameEn", type: "text", label: "English Name (optional)" },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    { name: "location", type: "text", label: "शहर / गाँव (Location)" },
    { name: "bio", type: "textarea", label: "परिचय (Bio)" },
    { name: "avatar", type: "upload", relationTo: "media", label: "चित्र (Avatar Upload)" },
    { name: "avatarUrl", type: "text", label: "चित्र URL (fallback)" },
    {
      name: "isEditorialBoard",
      type: "checkbox",
      defaultValue: false,
      label: "संपादन मंडल सदस्य (Editorial Board)",
    },
  ],
};
