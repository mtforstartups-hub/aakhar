import type { CollectionConfig } from "payload";
import { isStaff } from "./access";

export const Subscribers: CollectionConfig = {
  slug: "subscribers",
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "phone", "joinedWhatsApp", "source", "createdAt"],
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
    { name: "phone", type: "text", label: "फ़ोन नंबर (Phone)" },
    {
      name: "joinedWhatsApp",
      type: "checkbox",
      defaultValue: false,
      label: "WhatsApp चैनल से जुड़ल (WhatsApp Opt-in)",
    },
    {
      name: "source",
      type: "select",
      defaultValue: "newsletter",
      options: [
        { label: "Newsletter", value: "newsletter" },
        { label: "Magazine Download", value: "magazine-download" },
        { label: "Book Download", value: "book-download" },
        { label: "Periodical Download", value: "periodical-download" },
      ],
    },
  ],
};
