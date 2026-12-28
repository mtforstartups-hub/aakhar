import type { CollectionConfig } from "payload";
import { isOwnerOrStaff, isStaff } from "./access";

export const Orders: CollectionConfig = {
  slug: "orders",
  admin: {
    useAsTitle: "referenceNote",
    defaultColumns: ["user", "magazine", "amountInr", "status", "provider", "createdAt"],
  },
  access: {
    read: isOwnerOrStaff,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  fields: [
    { name: "user", type: "relationship", relationTo: "users", required: true },
    { name: "magazine", type: "relationship", relationTo: "magazines", required: true },
    { name: "amountInr", type: "number", required: true, defaultValue: 0 },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "paid",
      options: [
        { label: "भुगतान सफल (Paid)", value: "paid" },
        { label: "प्रतीक्षारत (Pending)", value: "pending" },
        { label: "निरस्त (Revoked)", value: "revoked" },
      ],
    },
    {
      name: "provider",
      type: "select",
      required: true,
      defaultValue: "manual",
      options: [
        { label: "मैनुअल अनलॉक (Manual)", value: "manual" },
        { label: "डेमो टेस्ट (Demo)", value: "demo" },
        { label: "Razorpay", value: "razorpay" },
      ],
    },
    { name: "referenceNote", type: "text", label: "संदर्भ टिप्पणी (UTR / Note)" },
  ],
};
