import path from "node:path";
import type { CollectionConfig } from "payload";
import { isStaff } from "./access";

/**
 * Private PDF storage collection for paid/full magazines.
 * Strictly staff-only read so raw full PDFs can NEVER be downloaded directly via /api/magazine-files/file/*.
 * Readers access magazines ONLY via /api/reader/magazines/[slug]/file after server-side paywall verification.
 */
export const MagazineFiles: CollectionConfig = {
  slug: "magazine-files",
  admin: {
    useAsTitle: "label",
    description: "निजी ई-पत्रिका PDF फाइल (सीधे डाउनलोड से सुरक्षित)।",
  },
  access: {
    read: isStaff,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  upload: {
    staticDir: path.resolve(
      /*turbopackIgnore: true*/ process.cwd(),
      process.env.STORAGE_ROOT || "./storage",
      "private/magazine-pdfs"
    ),
    mimeTypes: ["application/pdf"],
  },
  fields: [
    {
      name: "label",
      type: "text",
      required: true,
      label: "फाइल के नाव (Label)",
    },
  ],
};
