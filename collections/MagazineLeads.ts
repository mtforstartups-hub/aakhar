import type { CollectionConfig } from "payload";
import { isStaff } from "./access";

export const MagazineLeads: CollectionConfig = {
  slug: "magazine-leads",
  admin: {
    useAsTitle: "name",
    defaultColumns: [
      "name",
      "email",
      "phone",
      "magazine",
      "joinedNewsletter",
      "joinedWhatsApp",
      "status",
      "createdAt",
    ],
    description: "ई-पत्रिका PDF डाउनलोड खातिर पाठक के विवरण आ सदस्यता विकल्प।",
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
      name: "magazine",
      type: "relationship",
      relationTo: "magazines",
      required: true,
      index: true,
      label: "ई-पत्रिका अंक (Magazine)",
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
