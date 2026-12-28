import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload-queries";
import { estimateReadingTime, slugify } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title = String(body?.title || "").trim();
    const authorName = String(body?.authorName || "").trim();
    const location = String(body?.location || "").trim() || undefined;
    const categoryId = body?.categoryId;
    const format = ["article", "poetry", "story", "news"].includes(body?.format)
      ? body.format
      : "article";
    const text = String(body?.body || "").trim();

    if (title.length < 3) {
      return NextResponse.json({ error: "कृपया रचना के शीर्षक लिखीं।" }, { status: 400 });
    }
    if (authorName.length < 2) {
      return NextResponse.json({ error: "कृपया रचनाकार के नाव लिखीं।" }, { status: 400 });
    }
    if (text.length < 30) {
      return NextResponse.json(
        { error: "रचना बहुत छोट बा — कम से कम 30 अक्षर लिखीं।" },
        { status: 400 }
      );
    }

    const payload = await getPayloadClient();

    // Resolve category
    const cats = await payload.find({
      collection: "categories",
      where: categoryId
        ? { id: { equals: categoryId } }
        : { slug: { equals: "chintan" } },
      limit: 1,
      overrideAccess: true,
    });
    const resolvedCategory = cats.docs[0];
    if (!resolvedCategory) {
      return NextResponse.json({ error: "मान्य स्तंभ चुनें।" }, { status: 400 });
    }

    // Match existing author or create a new author entry
    const foundAuthors = await payload.find({
      collection: "authors",
      where: { name: { equals: authorName } },
      limit: 1,
      overrideAccess: true,
    });
    let authorId = foundAuthors.docs[0]?.id;
    if (!authorId) {
      const createdAuthor = await payload.create({
        collection: "authors",
        data: {
          name: authorName,
          slug: slugify(authorName, "author"),
          location,
          isEditorialBoard: false,
        },
        overrideAccess: true,
      });
      authorId = createdAuthor.id;
    }

    const excerpt = text.replace(/\s+/g, " ").slice(0, 180) + (text.length > 180 ? "…" : "");

    await payload.create({
      collection: "posts",
      data: {
        title,
        slug: `${slugify(title, "rachana")}-${Date.now().toString(36).slice(-4)}`,
        subtitle: location ? `रचनाकार: ${authorName} (${location})` : `रचनाकार: ${authorName}`,
        excerpt,
        markdownBody: text,
        format,
        category: resolvedCategory.id,
        author: authorId,
        status: "pending",
        isFeatured: false,
        isBreaking: false,
        readingTimeMin: estimateReadingTime(text),
      },
      overrideAccess: true,
    });

    return NextResponse.json(
      {
        ok: true,
        message: "राउर रचना Payload संपादन मंडल लगे पहुँच गइल! समीक्षा के बाद प्रकाशित कइल जाई।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Submission error:", err);
    return NextResponse.json({ error: "रचना भेजे में समस्या आइल।" }, { status: 500 });
  }
}
