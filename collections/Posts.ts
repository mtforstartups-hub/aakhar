import type { CollectionConfig } from "payload";
import { isStaff, isStaffUser } from "./access";
import { estimateReadingTime, slugify } from "../lib/utils";

function extractPlainTextFromLexical(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const rec = node as Record<string, unknown>;
  let text = typeof rec.text === "string" ? rec.text + " " : "";
  if (Array.isArray(rec.children)) {
    for (const child of rec.children) {
      text += extractPlainTextFromLexical(child);
    }
  }
  if (rec.root) {
    text += extractPlainTextFromLexical(rec.root);
  }
  return text;
}

export const Posts: CollectionConfig = {
  slug: "posts",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "format", "category", "author", "status", "publishedAt"],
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
        if (!data) return data;
        if (!data.slug && data.title) {
          data.slug = slugify(String(data.title), "rachana");
        }
        return data;
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        const lexicalText = extractPlainTextFromLexical(data.content);
        const bodySource = lexicalText.trim() || String(data.markdownBody || "");
        if (bodySource.trim()) {
          data.readingTimeMin = estimateReadingTime(bodySource);
        }
        if (
          data.status === "published" &&
          !data.publishedAt &&
          !originalDoc?.publishedAt
        ) {
          data.publishedAt = new Date().toISOString();
        }
        return data;
      },
    ],
  },
  fields: [
    { name: "title", type: "text", required: true, label: "शीर्षक (Title)" },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    { name: "subtitle", type: "text", label: "उप-शीर्षक (Subtitle)" },
    { name: "excerpt", type: "textarea", required: true, label: "संक्षिप्त परिचय (Excerpt)" },
    {
      name: "format",
      type: "select",
      required: true,
      defaultValue: "article",
      options: [
        { label: "लेख / ब्लॉग (Article)", value: "article" },
        { label: "कविता / ग़ज़ल / लोकगीत (Poetry)", value: "poetry" },
        { label: "कथा-कहानी (Story)", value: "story" },
        { label: "सांस्कृतिक समाचार (News)", value: "news" },
      ],
    },
    {
      name: "content",
      type: "richText",
      label: "मुख्य सामग्री (Rich Text Editor)",
    },
    {
      name: "markdownBody",
      type: "textarea",
      label: "सादा पाठ / मार्कडाउन (Fallback / Reader Submissions)",
      admin: {
        description: "अगर Rich Text खाली रही, त इ पाठ अपने आप वेबसाइट पर देखाई।",
      },
    },
    {
      type: "row",
      fields: [
        { name: "category", type: "relationship", relationTo: "categories", required: true },
        { name: "author", type: "relationship", relationTo: "authors", required: true },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "coverMedia", type: "upload", relationTo: "media", label: "कवर चित्र (Upload)" },
        { name: "coverImageUrl", type: "text", label: "कवर चित्र URL (seeded/external)" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "cardMedia", type: "upload", relationTo: "media", label: "कविता कार्ड चित्र (Upload)" },
        { name: "cardImageUrl", type: "text", label: "कविता कार्ड URL (seeded/external)" },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "status",
          type: "select",
          required: true,
          defaultValue: "draft",
          options: [
            { label: "ड्राफ्ट (Draft)", value: "draft" },
            { label: "समीक्षा बाकी (Pending Submission)", value: "pending" },
            { label: "प्रकाशित (Published)", value: "published" },
          ],
        },
        { name: "isFeatured", type: "checkbox", defaultValue: false, label: "प्रमुख रचना (Featured)" },
        { name: "isBreaking", type: "checkbox", defaultValue: false, label: "खास खबर (Breaking)" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "readingTimeMin", type: "number", defaultValue: 3, admin: { readOnly: true } },
        { name: "views", type: "number", defaultValue: 0, admin: { readOnly: true } },
        { name: "publishedAt", type: "date", label: "प्रकाशन तिथि" },
      ],
    },
  ],
};
