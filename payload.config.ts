import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "payload";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import sharp from "sharp";

import { Users } from "./collections/Users";
import { Media } from "./collections/Media";
import { MagazineFiles } from "./collections/MagazineFiles";
import { Authors } from "./collections/Authors";
import { Categories } from "./collections/Categories";
import { Posts } from "./collections/Posts";
import { Magazines } from "./collections/Magazines";
import { MagazineLeads } from "./collections/MagazineLeads";
import { Books } from "./collections/Books";
import { BookLeads } from "./collections/BookLeads";
import { Periodicals } from "./collections/Periodicals";
import { PeriodicalLeads } from "./collections/PeriodicalLeads";
import { Orders } from "./collections/Orders";
import { Entitlements } from "./collections/Entitlements";
import { Bookmarks } from "./collections/Bookmarks";
import { Subscribers } from "./collections/Subscribers";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const databaseUrl = process.env.DATABASE_URL || "file:./storage/aakhar.db";
if (databaseUrl.startsWith("file:")) {
  const rawDbPath = databaseUrl.slice("file:".length);
  const resolvedDbPath = path.isAbsolute(rawDbPath)
    ? rawDbPath
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawDbPath);
  mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
}

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: "— आखर भोजपुरी CMS",
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Posts,
    Magazines,
    MagazineFiles,
    MagazineLeads,
    Books,
    BookLeads,
    Periodicals,
    PeriodicalLeads,
    Authors,
    Categories,
    Media,
    Entitlements,
    Orders,
    Subscribers,
    Bookmarks,
    Users,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "aakhar-dev-payload-secret-change-in-prod",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: sqliteAdapter({
    client: {
      url: databaseUrl,
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    },
    push: true,
  }),
  sharp,
});
