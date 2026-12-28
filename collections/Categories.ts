import type { CollectionConfig } from "payload";
import { isStaff, publicRead } from "./access";
import { slugify } from "../lib/utils";

export const Categories: CollectionConfig = {
  slug: "categories",
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "nameEn", "section", "sortOrder"],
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
          data.slug = slugify(String(data.nameEn || data.name), "cat");
        }
        return data;
      },
    ],
  },
  fields: [
    { name: "name", type: "text", required: true, label: "स्तंभ के नाव (Devanagari)" },
    { name: "nameEn", type: "text", label: "English Label" },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    {
      name: "section",
      type: "select",
      required: true,
      defaultValue: "blog",
      options: [
        { label: "समाचार (News)", value: "news" },
        { label: "ब्लॉग / चिंतन (Blog)", value: "blog" },
        { label: "साहित्य (Literature)", value: "literature" },
        { label: "धरोहर (Heritage)", value: "heritage" },
      ],
    },
    { name: "description", type: "textarea", label: "विवरण" },
    { name: "sortOrder", type: "number", defaultValue: 0, label: "क्रम संख्या" },
  ],
};
