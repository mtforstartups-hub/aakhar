import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { extractDriveFileId, resolveDriveCoverUrl } from "./gdrive";
import type {
  AuthorRow,
  BookRow,
  CategoryRow,
  MagazineDisplayMode,
  MagazineRow,
  PeriodicalRow,
  PostFormat,
  PostWithRelations,
  SessionUser,
  TocItem,
  UserRole,
} from "./types";

function resolveMediaUrl(
  mediaField: unknown,
  fallbackUrl?: string | null
): string | null {
  if (mediaField && typeof mediaField === "object" && "url" in mediaField) {
    const url = (mediaField as { url?: unknown }).url;
    if (typeof url === "string" && url.length > 0) return url;
  }
  if (fallbackUrl && fallbackUrl.trim().length > 0) return fallbackUrl;
  return null;
}

function mapAuthor(doc: Record<string, unknown>): AuthorRow {
  return {
    id: String(doc.id),
    slug: String(doc.slug || ""),
    name: String(doc.name || ""),
    nameEn: doc.nameEn ? String(doc.nameEn) : null,
    location: doc.location ? String(doc.location) : null,
    bio: doc.bio ? String(doc.bio) : null,
    avatarUrl: resolveMediaUrl(doc.avatar, doc.avatarUrl as string | null),
    isEditorialBoard: Boolean(doc.isEditorialBoard),
    createdAt: String(doc.createdAt || ""),
  };
}

function mapCategory(doc: Record<string, unknown>): CategoryRow {
  return {
    id: String(doc.id),
    slug: String(doc.slug || ""),
    name: String(doc.name || ""),
    nameEn: doc.nameEn ? String(doc.nameEn) : null,
    section: (doc.section as CategoryRow["section"]) || "blog",
    description: doc.description ? String(doc.description) : null,
    sortOrder: Number(doc.sortOrder || 0),
  };
}

function mapPost(doc: Record<string, unknown>): PostWithRelations {
  const authorObj =
    doc.author && typeof doc.author === "object"
      ? mapAuthor(doc.author as Record<string, unknown>)
      : null;
  const catObj =
    doc.category && typeof doc.category === "object"
      ? mapCategory(doc.category as Record<string, unknown>)
      : null;

  return {
    id: String(doc.id),
    slug: String(doc.slug || ""),
    title: String(doc.title || ""),
    subtitle: doc.subtitle ? String(doc.subtitle) : null,
    excerpt: String(doc.excerpt || ""),
    body: String(doc.markdownBody || ""),
    lexicalContent: doc.content ?? null,
    format: (doc.format as PostFormat) || "article",
    coverImage: resolveMediaUrl(doc.coverMedia, doc.coverImageUrl as string | null),
    cardImage: resolveMediaUrl(doc.cardMedia, doc.cardImageUrl as string | null),
    categoryId: catObj?.id || String(doc.category || ""),
    authorId: authorObj?.id || String(doc.author || ""),
    status: (doc.status as PostWithRelations["status"]) || "draft",
    isFeatured: Boolean(doc.isFeatured),
    isBreaking: Boolean(doc.isBreaking),
    readingTimeMin: Number(doc.readingTimeMin || 3),
    views: Number(doc.views || 0),
    publishedAt: doc.publishedAt ? String(doc.publishedAt) : null,
    createdAt: String(doc.createdAt || ""),
    updatedAt: String(doc.updatedAt || ""),
    author: authorObj
      ? {
          id: authorObj.id,
          slug: authorObj.slug,
          name: authorObj.name,
          nameEn: authorObj.nameEn,
          location: authorObj.location,
          avatarUrl: authorObj.avatarUrl,
        }
      : null,
    category: catObj
      ? {
          id: catObj.id,
          slug: catObj.slug,
          name: catObj.name,
          nameEn: catObj.nameEn,
          section: catObj.section,
        }
      : null,
  };
}

function resolveMagazineCoverUrl(
  mediaField: unknown,
  fallbackUrl: string | null | undefined,
  slug: string,
  width: 480 | 800,
  preferCardSize = false
): string | null {
  if (mediaField && typeof mediaField === "object") {
    const obj = mediaField as {
      url?: unknown;
      sizes?: { card?: { url?: unknown } | null } | null;
    };
    if (preferCardSize && typeof obj.sizes?.card?.url === "string" && obj.sizes.card.url.length > 0) {
      return obj.sizes.card.url;
    }
    if (typeof obj.url === "string" && obj.url.length > 0) return obj.url;
  }
  const driveId = extractDriveFileId(fallbackUrl);
  if (driveId && slug) {
    return `/api/reader/magazines/${encodeURIComponent(slug)}/cover?w=${width}&v=${driveId.slice(0, 8)}`;
  }
  return resolveDriveCoverUrl(fallbackUrl, width);
}

function mapMagazine(doc: Record<string, unknown>): MagazineRow {
  const tocRaw = Array.isArray(doc.toc) ? doc.toc : [];
  const toc: TocItem[] = tocRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      title: String(item.title || ""),
      author: item.author ? String(item.author) : undefined,
      page: Math.max(1, Number(item.page || 1)),
      section: item.section ? String(item.section) : undefined,
    }));

  const pdfFileObj =
    doc.pdfFile && typeof doc.pdfFile === "object"
      ? (doc.pdfFile as Record<string, unknown>)
      : null;

  const displayModeRaw = String(doc.displayMode || "auto");
  const displayMode: MagazineDisplayMode =
    displayModeRaw === "flipbook" || displayModeRaw === "download" ? displayModeRaw : "auto";

  const categories = Array.isArray(doc.categories)
    ? doc.categories.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const tags = Array.isArray(doc.tags)
    ? doc.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  return {
    id: String(doc.id),
    slug: String(doc.slug || ""),
    title: String(doc.title || ""),
    subtitle: doc.subtitle ? String(doc.subtitle) : null,
    volume: doc.volume ? String(doc.volume) : null,
    issueNumber: doc.issueNumber ? String(doc.issueNumber) : null,
    issuePeriod: doc.issuePeriod ? String(doc.issuePeriod) : null,
    issueYear:
      doc.issueYear !== null && doc.issueYear !== undefined && Number.isFinite(Number(doc.issueYear))
        ? Number(doc.issueYear)
        : null,
    editors: doc.editors ? String(doc.editors) : null,
    categories,
    tags,
    displayMode,
    issn: doc.issn ? String(doc.issn) : null,
    description: doc.description ? String(doc.description) : null,
    coverImage: resolveMagazineCoverUrl(
      doc.coverMedia,
      doc.coverImageUrl as string | null,
      String(doc.slug || ""),
      800,
      false
    ),
    coverImageThumb: resolveMagazineCoverUrl(
      doc.coverMedia,
      doc.coverImageUrl as string | null,
      String(doc.slug || ""),
      480,
      true
    ),
    driveCoverUrl: extractDriveFileId(doc.coverImageUrl as string | null)
      ? String(doc.coverImageUrl).trim()
      : null,
    drivePdfUrl: doc.drivePdfUrl ? String(doc.drivePdfUrl) : null,
    fullPdfKey: pdfFileObj?.filename ? String(pdfFileObj.filename) : "",
    previewPdfKey: doc.previewPdfKey ? String(doc.previewPdfKey) : "",
    pageCount: Math.max(1, Number(doc.pageCount || 1)),
    freePreviewPages: Math.max(1, Number(doc.freePreviewPages || 5)),
    isPaid: Boolean(doc.isPaid),
    priceInr: Number(doc.priceInr || 0),
    tocJson: JSON.stringify(toc),
    status: (doc.status as MagazineRow["status"]) || "draft",
    publishedAt: doc.publishedAt ? String(doc.publishedAt) : null,
    createdAt: String(doc.createdAt || ""),
  };
}

export async function getPayloadClient() {
  return getPayload({ config });
}

export function isStaffRole(role: string | null | undefined): boolean {
  return role === "admin" || role === "editor";
}

export async function getCurrentUser(reqHeaders?: Headers): Promise<SessionUser | null> {
  try {
    const payload = await getPayloadClient();
    const hdrs = reqHeaders ?? (await headers());
    const { user } = await payload.auth({ headers: hdrs, canSetHeaders: false });
    if (!user) return null;
    const u = user as unknown as Record<string, unknown>;
    return {
      id: String(u.id),
      name: String(u.name || u.email || "पाठक"),
      email: String(u.email || ""),
      role: (u.role as UserRole) || "reader",
    };
  } catch {
    return null;
  }
}

export async function getCategories(): Promise<CategoryRow[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "categories",
    sort: "sortOrder",
    limit: 50,
    depth: 0,
  });
  return res.docs.map((d) => mapCategory(d as unknown as Record<string, unknown>));
}

export async function getCategoryBySlug(slug: string): Promise<CategoryRow | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "categories",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  });
  return res.docs[0] ? mapCategory(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function getAuthors(): Promise<AuthorRow[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "authors",
    sort: "name",
    limit: 100,
    depth: 1,
  });
  return res.docs.map((d) => mapAuthor(d as unknown as Record<string, unknown>));
}

export async function getAuthorBySlug(slug: string): Promise<AuthorRow | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "authors",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  });
  return res.docs[0] ? mapAuthor(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function getPublishedPosts(limit = 50): Promise<PostWithRelations[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    limit,
    depth: 2,
  });
  return res.docs.map((d) => mapPost(d as unknown as Record<string, unknown>));
}

export async function getPostBySlug(slug: string): Promise<PostWithRelations | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: {
      and: [{ slug: { equals: slug } }, { status: { equals: "published" } }],
    },
    limit: 1,
    depth: 2,
  });
  return res.docs[0] ? mapPost(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function getRelatedPosts(
  postId: string,
  categoryId: string,
  limit = 4
): Promise<PostWithRelations[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: {
      and: [
        { status: { equals: "published" } },
        { id: { not_equals: postId } },
        { category: { equals: categoryId } },
      ],
    },
    sort: "-publishedAt",
    limit,
    depth: 2,
  });

  const primary = res.docs.map((d) => mapPost(d as unknown as Record<string, unknown>));
  if (primary.length >= limit) return primary;

  const fallback = await payload.find({
    collection: "posts",
    where: {
      and: [{ status: { equals: "published" } }, { id: { not_equals: postId } }],
    },
    sort: "-publishedAt",
    limit,
    depth: 2,
  });
  const seen = new Set(primary.map((p) => p.id));
  const combined = [
    ...primary,
    ...fallback.docs
      .map((d) => mapPost(d as unknown as Record<string, unknown>))
      .filter((p) => !seen.has(p.id)),
  ];
  return combined.slice(0, limit);
}

export async function getPostsByCategory(
  categoryId: string,
  limit = 40
): Promise<PostWithRelations[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: {
      and: [{ status: { equals: "published" } }, { category: { equals: categoryId } }],
    },
    sort: "-publishedAt",
    limit,
    depth: 2,
  });
  return res.docs.map((d) => mapPost(d as unknown as Record<string, unknown>));
}

export async function getPostsByAuthor(authorId: string): Promise<PostWithRelations[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: {
      and: [{ status: { equals: "published" } }, { author: { equals: authorId } }],
    },
    sort: "-publishedAt",
    limit: 100,
    depth: 2,
  });
  return res.docs.map((d) => mapPost(d as unknown as Record<string, unknown>));
}

function normalizeWpUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (trimmed.startsWith("http://bhojpurisahityangan.com/")) {
    return trimmed.replace("http://", "https://");
  }
  return trimmed;
}

function resolveBookCoverUrl(
  mediaField: unknown,
  fallbackUrl: string | null | undefined,
  slug: string,
  width: 480 | 800,
  preferCardSize = false
): string | null {
  if (mediaField && typeof mediaField === "object") {
    const obj = mediaField as {
      url?: unknown;
      sizes?: { card?: { url?: unknown } | null } | null;
    };
    if (preferCardSize && typeof obj.sizes?.card?.url === "string" && obj.sizes.card.url.length > 0) {
      return obj.sizes.card.url;
    }
    if (typeof obj.url === "string" && obj.url.length > 0) return obj.url;
  }
  const driveId = extractDriveFileId(fallbackUrl);
  if (driveId && slug) {
    return `/api/reader/books/${encodeURIComponent(slug)}/cover?w=${width}&v=${driveId.slice(0, 8)}`;
  }
  const normalized = normalizeWpUrl(fallbackUrl);
  return normalized || null;
}

function mapBook(doc: Record<string, unknown>): BookRow {
  const slug = String(doc.slug || "");
  const coverUrlRaw = doc.coverImageUrl as string | null | undefined;
  const categories = Array.isArray(doc.categories)
    ? doc.categories.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const tags = Array.isArray(doc.tags)
    ? doc.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  return {
    id: String(doc.id),
    slug,
    title: String(doc.title || ""),
    subtitle: doc.subtitle ? String(doc.subtitle) : null,
    authorCredit: doc.authorCredit ? String(doc.authorCredit) : null,
    genre: doc.genre ? String(doc.genre) : null,
    uploadYear:
      doc.uploadYear !== null &&
      doc.uploadYear !== undefined &&
      Number.isFinite(Number(doc.uploadYear))
        ? Number(doc.uploadYear)
        : null,
    categories,
    tags,
    coverImage: resolveBookCoverUrl(doc.coverMedia, coverUrlRaw, slug, 800, false),
    coverImageThumb: resolveBookCoverUrl(doc.coverMedia, coverUrlRaw, slug, 480, true),
    driveCoverUrl: extractDriveFileId(coverUrlRaw) ? String(coverUrlRaw).trim() : null,
    pdfUrl: normalizeWpUrl(doc.pdfUrl ? String(doc.pdfUrl) : ""),
    description: doc.description ? String(doc.description) : null,
    status: (doc.status as BookRow["status"]) || "draft",
    publishedAt: doc.publishedAt ? String(doc.publishedAt) : null,
    createdAt: String(doc.createdAt || ""),
  };
}

function resolvePeriodicalCoverUrl(
  mediaField: unknown,
  fallbackUrl: string | null | undefined,
  slug: string,
  width: 480 | 800,
  preferCardSize = false
): string | null {
  if (mediaField && typeof mediaField === "object") {
    const obj = mediaField as {
      url?: unknown;
      sizes?: { card?: { url?: unknown } | null } | null;
    };
    if (preferCardSize && typeof obj.sizes?.card?.url === "string" && obj.sizes.card.url.length > 0) {
      return obj.sizes.card.url;
    }
    if (typeof obj.url === "string" && obj.url.length > 0) return obj.url;
  }
  const driveId = extractDriveFileId(fallbackUrl);
  if (driveId && slug) {
    return `/api/reader/periodicals/${encodeURIComponent(slug)}/cover?w=${width}&v=${driveId.slice(0, 8)}`;
  }
  const normalized = normalizeWpUrl(fallbackUrl);
  return normalized || null;
}

function mapPeriodical(doc: Record<string, unknown>): PeriodicalRow {
  const slug = String(doc.slug || "");
  const coverUrlRaw = doc.coverImageUrl as string | null | undefined;
  const categories = Array.isArray(doc.categories)
    ? doc.categories.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const tags = Array.isArray(doc.tags)
    ? doc.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  return {
    id: String(doc.id),
    slug,
    title: String(doc.title || ""),
    publicationName: doc.publicationName ? String(doc.publicationName) : null,
    subtitle: doc.subtitle ? String(doc.subtitle) : null,
    issueNumber: doc.issueNumber ? String(doc.issueNumber) : null,
    issuePeriod: doc.issuePeriod ? String(doc.issuePeriod) : null,
    issueYear:
      doc.issueYear !== null &&
      doc.issueYear !== undefined &&
      Number.isFinite(Number(doc.issueYear))
        ? Number(doc.issueYear)
        : null,
    uploadYear:
      doc.uploadYear !== null &&
      doc.uploadYear !== undefined &&
      Number.isFinite(Number(doc.uploadYear))
        ? Number(doc.uploadYear)
        : null,
    editors: doc.editors ? String(doc.editors) : null,
    categories,
    tags,
    coverImage: resolvePeriodicalCoverUrl(doc.coverMedia, coverUrlRaw, slug, 800, false),
    coverImageThumb: resolvePeriodicalCoverUrl(doc.coverMedia, coverUrlRaw, slug, 480, true),
    driveCoverUrl: extractDriveFileId(coverUrlRaw) ? String(coverUrlRaw).trim() : null,
    pdfUrl: normalizeWpUrl(doc.pdfUrl ? String(doc.pdfUrl) : ""),
    description: doc.description ? String(doc.description) : null,
    status: (doc.status as PeriodicalRow["status"]) || "draft",
    publishedAt: doc.publishedAt ? String(doc.publishedAt) : null,
    createdAt: String(doc.createdAt || ""),
  };
}

export async function getPublishedMagazines(): Promise<MagazineRow[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "magazines",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    limit: 500,
    depth: 2,
  });
  return res.docs.map((d) => mapMagazine(d as unknown as Record<string, unknown>));
}

export async function getMagazineBySlug(slug: string): Promise<MagazineRow | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "magazines",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  });
  return res.docs[0] ? mapMagazine(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function getPublishedBooks(): Promise<BookRow[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "books",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    limit: 500,
    depth: 1,
  });
  return res.docs.map((d) => mapBook(d as unknown as Record<string, unknown>));
}

export async function getBookBySlug(slug: string): Promise<BookRow | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "books",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  return res.docs[0] ? mapBook(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function getPublishedPeriodicals(): Promise<PeriodicalRow[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "periodicals",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    limit: 1000,
    depth: 1,
  });
  return res.docs.map((d) => mapPeriodical(d as unknown as Record<string, unknown>));
}

export async function getPeriodicalBySlug(slug: string): Promise<PeriodicalRow | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "periodicals",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  });
  return res.docs[0] ? mapPeriodical(res.docs[0] as unknown as Record<string, unknown>) : null;
}

export async function userHasMagazineAccess(
  userId: string | null | undefined,
  userRole: string | null | undefined,
  magazine: Pick<MagazineRow, "id" | "isPaid">
): Promise<boolean> {
  if (!magazine.isPaid) return true;
  if (isStaffRole(userRole)) return true;
  if (!userId) return false;

  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "entitlements",
    where: {
      and: [{ user: { equals: userId } }, { magazine: { equals: magazine.id } }],
    },
    limit: 1,
    overrideAccess: true,
  });

  return res.docs.length > 0;
}

export async function isPostBookmarked(userId: string, postId: string): Promise<boolean> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "bookmarks",
    where: {
      and: [{ user: { equals: userId } }, { post: { equals: postId } }],
    },
    limit: 1,
    overrideAccess: true,
  });
  return res.docs.length > 0;
}

export async function getUserAccountLibrary(userId: string) {
  const payload = await getPayloadClient();
  const [bmRes, entRes] = await Promise.all([
    payload.find({
      collection: "bookmarks",
      where: { user: { equals: userId } },
      depth: 2,
      limit: 100,
      overrideAccess: true,
    }),
    payload.find({
      collection: "entitlements",
      where: { user: { equals: userId } },
      depth: 2,
      limit: 100,
      overrideAccess: true,
    }),
  ]);

  const savedPosts = bmRes.docs
    .map((b) => {
      const p = (b as unknown as Record<string, unknown>).post;
      return p && typeof p === "object" ? mapPost(p as Record<string, unknown>) : null;
    })
    .filter((p): p is PostWithRelations => Boolean(p));

  const unlockedMagazines = entRes.docs
    .map((e) => {
      const m = (e as unknown as Record<string, unknown>).magazine;
      return m && typeof m === "object" ? mapMagazine(m as Record<string, unknown>) : null;
    })
    .filter((m): m is MagazineRow => Boolean(m));

  return { savedPosts, unlockedMagazines };
}
