import { NextResponse } from "next/server";
import { getCurrentUser, getPayloadClient } from "@/lib/payload-queries";

export async function POST(req: Request) {
  const user = await getCurrentUser(req.headers);
  if (!user) {
    return NextResponse.json({ error: "कृपया पहिले लॉगिन करीं।" }, { status: 401 });
  }

  const body = await req.json();
  const postId = body?.postId;
  if (!postId) {
    return NextResponse.json({ error: "postId required" }, { status: 400 });
  }

  const payload = await getPayloadClient();
  const existing = await payload.find({
    collection: "bookmarks",
    where: {
      and: [{ user: { equals: user.id } }, { post: { equals: postId } }],
    },
    limit: 1,
    overrideAccess: true,
  });

  if (existing.docs[0]) {
    await payload.delete({
      collection: "bookmarks",
      id: existing.docs[0].id,
      overrideAccess: true,
    });
    return NextResponse.json({ saved: false });
  }

  await payload.create({
    collection: "bookmarks",
    data: {
      user: Number.isNaN(Number(user.id)) ? user.id : Number(user.id),
      post: Number.isNaN(Number(postId)) ? postId : Number(postId),
    } as never,
    overrideAccess: true,
  });

  return NextResponse.json({ saved: true });
}
