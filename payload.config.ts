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
import { Orders } from "./collections/Orders";
import { Entitlements } from "./collections/Entitlements";
import { Bookmarks } from "./collections/Bookmarks";
import { Subscribers } from "./collections/Subscribers";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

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
      url: process.env.DATABASE_URL || "file:./storage/aakhar.db",
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    },
    push: true,
  }),
  sharp,
});
