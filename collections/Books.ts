import type { CollectionConfig } from "payload";
import { isStaff, isStaffUser } from "./access";
import { extractDriveFileId, getOrCacheDriveCoverWebp } from "../lib/gdrive";
import { slugify } from "../lib/utils";

export const Books: CollectionConfig = {
  slug: "books",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "authorCredit", "genre", "uploadYear", "status"],
    description: "किताब-घर खातिर भोजपुरी पुस्तक संग्रह (PDF / Google Drive लिंक)।",
  },
  access: {
    read: ({ req: { user } }) => {
      if (isStaffUser(user)) return true;
      return { status: { equals: "published" } };
    },
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && (data.subtitle || data.title)) {
          data.slug = slugify(String(data.subtitle || data.title), "book");
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req.context?.skipCoverCache) return doc;
        if (
          !doc.coverMedia &&
          typeof doc.coverImageUrl === "string" &&
          extractDriveFileId(doc.coverImageUrl)
        ) {
          try {
            await getOrCacheDriveCoverWebp(doc.coverImageUrl, 480);
            await getOrCacheDriveCoverWebp(doc.coverImageUrl, 800);
          } catch (err) {
            req.payload.logger.warn({
              msg: "Skipping Drive cover pre-cache for book (will retry on first request)",
              bookId: doc.id,
              reason: err instanceof Error ? err.message : String(err),
            });
          }
        }
        return doc;
      },
    ],
  },
  fields: [
    { name: "title", type: "text", required: true, label: "पुस्तक के शीर्षक (Title)" },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    {
      name: "subtitle",
      type: "text",
      label: "अंग्रेजी शीर्षक (English / Transliterated Title)",
    },
    { name: "authorCredit", type: "text", label: "लेखक / संपादन (Author / Credit)" },
    {
      type: "row",
      fields: [
        { name: "genre", type: "text", index: true, label: "विधा (Genre)" },
        {
          name: "uploadYear",
          type: "number",
          index: true,
          label: "प्रकाशन / अपलोड वर्ष (Year)",
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "categories",
          type: "text",
          hasMany: true,
          label: "श्रेणी (Categories)",
          admin: {
            description: "हर श्रेणी लिख के Enter दबाईं (जइसे: किताब, लेखक, उपन्यास)",
          },
        },
        {
          name: "tags",
          type: "text",
          hasMany: true,
          label: "टैग (Tags)",
          admin: {
            description: "हर टैग लिख के Enter दबाईं",
          },
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "coverMedia",
          type: "upload",
          relationTo: "media",
          label: "आवरण चित्र अपलोड (Upload Cover — Optional)",
        },
        {
          name: "coverImageUrl",
          type: "text",
          label: "आवरण चित्र URL (WP / Google Drive Cover URL)",
        },
      ],
    },
    {
      name: "pdfUrl",
      type: "text",
      required: true,
      label: "पुस्तक PDF लिंक (Direct PDF / Google Drive URL)",
      admin: {
        description: "सीधे PDF URL भा Google Drive शेयर लिंक पेस्ट करीं।",
      },
    },
    { name: "description", type: "textarea", label: "संक्षिप्त परिचय (Optional)" },
    {
      type: "row",
      fields: [
        {
          name: "status",
          type: "select",
          defaultValue: "published",
          required: true,
          options: [
            { label: "ड्राफ्ट (Draft)", value: "draft" },
            { label: "प्रकाशित (Published)", value: "published" },
          ],
        },
        { name: "publishedAt", type: "date", label: "तिथि (Published / Upload Date)" },
      ],
    },
  ],
};
