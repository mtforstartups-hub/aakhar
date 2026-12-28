import type { CollectionConfig } from "payload";
import { isOwnerOrStaff, isStaff } from "./access";

export const Entitlements: CollectionConfig = {
  slug: "entitlements",
  admin: {
    useAsTitle: "grantedBy",
    defaultColumns: ["user", "magazine", "grantedBy", "createdAt"],
    description: "इहाँ से कवनो पाठक के सशुल्क ई-पत्रिका के पूरा पहुँच दीं भा हटाईं।",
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
    { name: "grantedBy", type: "text", defaultValue: "admin-manual", label: "अनुमति स्रोत" },
    { name: "note", type: "text", label: "टिप्पणी (Note)" },
  ],
};
