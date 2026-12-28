import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CollectionConfig } from "payload";
import { isStaff, isStaffUser } from "./access";
import { processMagazinePdf } from "../lib/pdf";
import { savePrivateFile } from "../lib/storage";
import { slugify } from "../lib/utils";

export const Magazines: CollectionConfig = {
  slug: "magazines",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "issuePeriod", "pageCount", "freePreviewPages", "isPaid", "status"],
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
        if (data && !data.slug && data.title) {
          data.slug = slugify(String(data.title), "magazine");
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        // Prevent recursive hook invocation when updating pageCount & previewPdfKey
        if (req.context?.skipPdfProcess) return doc;
        if (!doc.pdfFile) return doc;

        try {
          const pdfFileId =
            typeof doc.pdfFile === "object" && doc.pdfFile !== null
              ? doc.pdfFile.id
              : doc.pdfFile;

          const fileDoc = await req.payload.findByID({
            collection: "magazine-files",
            id: pdfFileId,
            overrideAccess: true,
            req,
          });

          const filename = fileDoc?.filename;
          if (!filename) return doc;

          const fullPath = path.resolve(
            process.cwd(),
            process.env.STORAGE_ROOT || "./storage",
            "private",
            "magazine-pdfs",
            filename
          );

          const fullBytes = await readFile(fullPath);
          const freePages = Math.max(1, Number(doc.freePreviewPages) || 5);
          const processed = await processMagazinePdf(fullBytes, freePages);

          const previewKey = `previews/${doc.id}-preview.pdf`;
          await savePrivateFile(previewKey, processed.previewBytes);

          if (
            doc.pageCount !== processed.pageCount ||
            doc.previewPdfKey !== previewKey ||
            doc.freePreviewPages !== processed.previewPageCount
          ) {
            await req.payload.update({
              collection: "magazines",
              id: doc.id,
              data: {
                pageCount: processed.pageCount,
                freePreviewPages: processed.previewPageCount,
                previewPdfKey: previewKey,
              },
              overrideAccess: true,
              context: { skipPdfProcess: true },
              req,
            });
          }
        } catch (err) {
          req.payload.logger.error({
            msg: "Failed to trim preview PDF for magazine",
            magazineId: doc.id,
            err,
          });
        }

        return doc;
      },
    ],
  },
  fields: [
    { name: "title", type: "text", required: true, label: "अंक के शीर्षक (Title)" },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    { name: "subtitle", type: "text", label: "उप-शीर्षक" },
    {
      type: "row",
      fields: [
        { name: "volume", type: "text", label: "वर्ष (Volume)" },
        { name: "issueNumber", type: "text", label: "अंक (Issue)" },
        { name: "issuePeriod", type: "text", label: "माह-वर्ष (Period)" },
        { name: "issn", type: "text", defaultValue: "2395-7255", label: "ISSN" },
      ],
    },
    { name: "description", type: "textarea", label: "संक्षिप्त परिचय" },
    {
      type: "row",
      fields: [
        { name: "coverMedia", type: "upload", relationTo: "media", label: "आवरण चित्र (Upload)" },
        { name: "coverImageUrl", type: "text", label: "आवरण चित्र URL (fallback)" },
      ],
    },
    {
      name: "pdfFile",
      type: "upload",
      relationTo: "magazine-files",
      required: true,
      label: "ई-पत्रिका PDF फाइल (Private Upload)",
      admin: {
        description: "अपलोड करते ही पहिला फ्री पन्ना के सुरक्षित प्रीव्यू PDF अपने आप बन जाई।",
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "isPaid",
          type: "checkbox",
          defaultValue: true,
          label: "सशुल्क / पेवाल (Paid Magazine)",
        },
        { name: "priceInr", type: "number", defaultValue: 49, label: "मूल्य ₹ (INR)" },
        {
          name: "freePreviewPages",
          type: "number",
          defaultValue: 5,
          min: 1,
          label: "फ्री झलक पन्ना (Free Preview Pages)",
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "pageCount",
          type: "number",
          defaultValue: 1,
          admin: { readOnly: true },
          label: "कुल पन्ना (Auto-detected)",
        },
        {
          name: "previewPdfKey",
          type: "text",
          admin: { readOnly: true },
          label: "प्रीव्यू फाइल कुंजी (Auto-generated)",
        },
      ],
    },
    {
      name: "toc",
      type: "array",
      label: "विषय-सूची (Table of Contents)",
      fields: [
        { name: "title", type: "text", required: true, label: "रचना शीर्षक" },
        { name: "author", type: "text", label: "लेखक" },
        { name: "page", type: "number", required: true, min: 1, label: "पन्ना संख्या" },
        { name: "section", type: "text", label: "स्तंभ" },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "status",
          type: "select",
          defaultValue: "draft",
          required: true,
          options: [
            { label: "ड्राफ्ट (Draft)", value: "draft" },
            { label: "प्रकाशित (Published)", value: "published" },
          ],
        },
        { name: "publishedAt", type: "date", label: "प्रकाशन तिथि" },
      ],
    },
  ],
};
