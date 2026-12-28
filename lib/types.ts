export type UserRole = "reader" | "editor" | "admin";
export type CategorySection = "news" | "blog" | "literature" | "heritage";
export type PostFormat = "article" | "poetry" | "story" | "news";
export type PostStatus = "draft" | "pending" | "published";
export type MagazineStatus = "draft" | "published";
export type MagazineDisplayMode = "auto" | "flipbook" | "download";
export type OrderStatus = "paid" | "pending" | "revoked";
export type OrderProvider = "manual" | "demo" | "razorpay";

export interface TocItem {
  title: string;
  author?: string;
  page: number;
  section?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthorRow {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  location: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isEditorialBoard: boolean;
  createdAt: string;
}

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  section: CategorySection;
  description: string | null;
  sortOrder: number;
}

export interface PostRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  body: string;
  lexicalContent?: unknown | null;
  format: PostFormat;
  coverImage: string | null;
  cardImage: string | null;
  categoryId: string;
  authorId: string;
  status: PostStatus;
  isFeatured: boolean;
  isBreaking: boolean;
  readingTimeMin: number;
  views: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostWithRelations extends PostRow {
  author: Pick<AuthorRow, "id" | "slug" | "name" | "nameEn" | "location" | "avatarUrl"> | null;
  category: Pick<CategoryRow, "id" | "slug" | "name" | "nameEn" | "section"> | null;
}

export interface MagazineRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  volume: string | null;
  issueNumber: string | null;
  issuePeriod: string | null;
  issueYear: number | null;
  editors: string | null;
  categories: string[];
  tags: string[];
  displayMode: MagazineDisplayMode;
  issn: string | null;
  description: string | null;
  coverImage: string | null;
  coverImageThumb: string | null;
  driveCoverUrl: string | null;
  drivePdfUrl: string | null;
  fullPdfKey: string;
  previewPdfKey: string;
  pageCount: number;
  freePreviewPages: number;
  isPaid: boolean;
  priceInr: number;
  tocJson: string;
  status: MagazineStatus;
  publishedAt: string | null;
  createdAt: string;
}

export interface BookRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  authorCredit: string | null;
  genre: string | null;
  uploadYear: number | null;
  categories: string[];
  tags: string[];
  coverImage: string | null;
  coverImageThumb: string | null;
  driveCoverUrl: string | null;
  pdfUrl: string;
  description: string | null;
  status: MagazineStatus;
  publishedAt: string | null;
  createdAt: string;
}

export interface PeriodicalRow {
  id: string;
  slug: string;
  title: string;
  publicationName: string | null;
  subtitle: string | null;
  issueNumber: string | null;
  issuePeriod: string | null;
  issueYear: number | null;
  uploadYear: number | null;
  editors: string | null;
  categories: string[];
  tags: string[];
  coverImage: string | null;
  coverImageThumb: string | null;
  driveCoverUrl: string | null;
  pdfUrl: string;
  description: string | null;
  status: MagazineStatus;
  publishedAt: string | null;
  createdAt: string;
}

export interface MediaRow {
  id: string;
  filename: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  createdAt: string;
}

export interface OrderRow {
  id: string;
  userId: string;
  magazineId: string;
  amountInr: number;
  status: OrderStatus;
  provider: OrderProvider;
  referenceNote: string | null;
  createdAt: string;
}

export interface EntitlementRow {
  id: string;
  userId: string;
  magazineId: string;
  grantedBy: string | null;
  createdAt: string;
}
