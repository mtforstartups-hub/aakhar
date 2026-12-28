import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CollectionConfig } from "payload";
import { isStaff, isStaffUser } from "./access";
import {
  DriveAccessError,
  extractDriveFileId,
  fetchDrivePdfBytes,
  getOrCacheDriveCoverWebp,
} from "../lib/gdrive";
import { processMagazinePdf } from "../lib/pdf";
import { savePrivateFile } from "../lib/storage";
import { slugify } from "../lib/utils";

export const Magazines: CollectionConfig = {
  slug: "magazines",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "issueYear", "issuePeriod", "displayMode", "isPaid", "status"],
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

        // Best-effort pre-cache of Google Drive cover image into local WebP variants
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
              msg: "Skipping Drive cover pre-cache for magazine (will retry on first request)",
              magazineId: doc.id,
              reason: err instanceof Error ? err.message : String(err),
            });
          }
        }

        try {
          let fullBytes: Buffer | null = null;

          if (doc.pdfFile) {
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
            if (filename) {
              const fullPath = path.resolve(
                /*turbopackIgnore: true*/ process.cwd(),
                process.env.STORAGE_ROOT || "./storage",
                "private",
                "magazine-pdfs",
                filename
              );
              fullBytes = await readFile(fullPath);
            }
          } else if (doc.drivePdfUrl && typeof doc.drivePdfUrl === "string") {
            try {
              fullBytes = await fetchDrivePdfBytes(doc.drivePdfUrl);
              await savePrivateFile(`drive-cache/${doc.id}.pdf`, fullBytes);
            } catch (err) {
              const message =
                err instanceof DriveAccessError
                  ? err.message
                  : err instanceof Error
                    ? err.message
                    : String(err);
              req.payload.logger.warn({
                msg: "Skipping Drive PDF preview build for magazine (will retry when accessed)",
                magazineId: doc.id,
                reason: message,
              });
              return doc;
            }
          }

          if (!fullBytes) return doc;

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
        { name: "issueYear", type: "number", index: true, label: "प्रकाशन वर्ष (Issue Year)" },
      ],
    },
    { name: "editors", type: "text", label: "संपादन (Editors)" },
    { name: "issn", type: "text", admin: { hidden: true } },
    {
      type: "row",
      fields: [
        {
          name: "categories",
          type: "text",
          hasMany: true,
          label: "श्रेणी (Categories)",
          admin: {
            description: "हर श्रेणी लिख के Enter दबाईं (जइसे: आखर, पत्र-पत्रिका)",
          },
        },
        {
          name: "tags",
          type: "text",
          hasMany: true,
          label: "टैग (Tags)",
          admin: {
            description: "हर टैग लिख के Enter दबाईं (पहिला टैग छोटा कार्ड पर दिखी)",
          },
        },
      ],
    },
    {
      name: "displayMode",
      type: "select",
      defaultValue: "auto",
      label: "प्रदर्शन शैली (Display Mode)",
      options: [
        { label: "स्वतः — नवीनतम 3 फ्लिपबुक, बाकी डाउनलोड (Auto)", value: "auto" },
        { label: "फ्लिपबुक कार्ड (Featured Flipbook)", value: "flipbook" },
        { label: "अभिलेखागार डाउनलोड कार्ड (Archive Download)", value: "download" },
      ],
    },
    { name: "description", type: "textarea", label: "संक्षिप्त परिचय" },
    {
      type: "row",
      fields: [
        {
          name: "coverMedia",
          type: "upload",
          relationTo: "media",
          label: "आवरण चित्र अपलोड (Upload Cover Photo — Optional)",
        },
        {
          name: "coverImageUrl",
          type: "text",
          label: "गूगल ड्राइव आवरण लिंक (Google Drive Cover URL)",
        },
      ],
    },
    {
      name: "drivePdfUrl",
      type: "text",
      label: "गूगल ड्राइव PDF लिंक (Google Drive PDF URL)",
      admin: {
        description: "गूगल ड्राइव फाइल के शेयर लिंक पेस्ट करीं (Anyone with the link सेट राखीं)।",
      },
    },
    {
      name: "pdfFile",
      type: "upload",
      relationTo: "magazine-files",
      required: false,
      label: "वैकल्पिक: सीधे PDF अपलोड (Optional Local PDF Upload)",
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
          defaultValue: false,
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
          defaultValue: "published",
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
