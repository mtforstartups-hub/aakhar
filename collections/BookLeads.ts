import type { CollectionConfig } from "payload";
import { isStaff } from "./access";

export const BookLeads: CollectionConfig = {
  slug: "book-leads",
  admin: {
    useAsTitle: "name",
    defaultColumns: [
      "name",
      "email",
      "phone",
      "book",
      "joinedNewsletter",
      "joinedWhatsApp",
      "status",
      "createdAt",
    ],
    description: "किताब-घर PDF डाउनलोड खातिर पाठक के विवरण आ सदस्यता विकल्प।",
  },
  access: {
    read: isStaff,
    create: () => true,
    update: isStaff,
    delete: isStaff,
  },
  fields: [
    { name: "name", type: "text", required: true, label: "नाम (Name)" },
    { name: "email", type: "email", required: true, index: true, label: "ईमेल (Email)" },
    { name: "phone", type: "text", required: true, label: "फ़ोन नंबर (Phone)" },
    {
      name: "book",
      type: "relationship",
      relationTo: "books",
      required: true,
      index: true,
      label: "पुस्तक (Book)",
    },
    {
      type: "row",
      fields: [
        {
          name: "joinedNewsletter",
          type: "checkbox",
          defaultValue: false,
          label: "न्यूज़लेटर से जुड़ल (Newsletter Opt-in)",
        },
        {
          name: "joinedWhatsApp",
          type: "checkbox",
          defaultValue: false,
          label: "WhatsApp चैनल से जुड़ल (WhatsApp Opt-in)",
        },
      ],
    },
    {
      name: "status",
      type: "select",
      defaultValue: "step1",
      options: [
        { label: "चरण 1 पूर्ण (Step 1)", value: "step1" },
        { label: "डाउनलोड अनलॉक (Completed)", value: "completed" },
      ],
    },
  ],
};
