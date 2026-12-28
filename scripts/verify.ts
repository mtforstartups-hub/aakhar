import { PDFDocument } from "pdf-lib";

const BASE = process.env.VERIFY_BASE_URL || "http://localhost:3000";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function run() {
  console.log(`🔍 Verifying Aakhar Bhojpuri at ${BASE}...`);

  // 1. Check public SSR routes
  const routes = [
    "/",
    "/explore",
    "/magazines",
    "/magazines/aakhar-march-april-2017",
    "/authors",
    "/about",
    "/submit",
    "/login",
    "/register",
    "/admin",
  ];
  for (const r of routes) {
    const res = await fetch(`${BASE}${r}`, { redirect: "manual" });
    assert(res.status === 200 || res.status === 302 || res.status === 307, `Route ${r} returned ${res.status}`);
    console.log(`  ✓ ${r} -> HTTP ${res.status}`);
  }

  // 2. Private magazine-files REST endpoint must block guests
  const privRes = await fetch(`${BASE}/api/magazine-files`);
  assert(privRes.status === 403 || privRes.status === 401, `Expected 401/403 on /api/magazine-files, got ${privRes.status}`);
  console.log(`  ✓ /api/magazine-files blocked for guests -> HTTP ${privRes.status}`);

  // 3. Guest fetch of paid magazine must return ONLY trimmed 5-page preview PDF
  const guestPdfRes = await fetch(`${BASE}/api/reader/magazines/aakhar-march-april-2017/file`);
  assert(guestPdfRes.status === 200, `Guest PDF expected 200, got ${guestPdfRes.status}`);
  assert(guestPdfRes.headers.get("x-aakhar-access") === "preview", `Expected x-aakhar-access: preview, got ${guestPdfRes.headers.get("x-aakhar-access")}`);
  const guestPdfBytes = new Uint8Array(await guestPdfRes.arrayBuffer());
  const guestDoc = await PDFDocument.load(guestPdfBytes);
  assert(guestDoc.getPageCount() === 5, `Guest PDF expected 5 pages, got ${guestDoc.getPageCount()}`);
  console.log(`  ✓ Guest paywall PDF verified -> ${guestDoc.getPageCount()} pages (preview only!)`);

  // 4. Login as admin and verify FULL 46-page PDF unlocks
  const loginRes = await fetch(`${BASE}/api/reader/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@aakhar.local",
      password: "AakharAdmin@2026",
    }),
  });
  assert(loginRes.status === 200, `Admin login failed: ${loginRes.status}`);
  const cookieHeader = loginRes.headers.getSetCookie?.().map((c) => c.split(";")[0]).join("; ") || loginRes.headers.get("set-cookie")?.split(";")[0] || "";
  assert(cookieHeader.length > 0, "Expected session cookie on login");

  const fullPdfRes = await fetch(`${BASE}/api/reader/magazines/aakhar-march-april-2017/file`, {
    headers: { Cookie: cookieHeader },
  });
  assert(fullPdfRes.status === 200, `Admin PDF expected 200, got ${fullPdfRes.status}`);
  assert(fullPdfRes.headers.get("x-aakhar-access") === "full", `Expected x-aakhar-access: full, got ${fullPdfRes.headers.get("x-aakhar-access")}`);
  const fullPdfBytes = new Uint8Array(await fullPdfRes.arrayBuffer());
  const fullDoc = await PDFDocument.load(fullPdfBytes);
  assert(fullDoc.getPageCount() === 46, `Admin PDF expected 46 pages, got ${fullDoc.getPageCount()}`);
  console.log(`  ✓ Admin full PDF verified -> ${fullDoc.getPageCount()} pages (unlocked!)`);

  console.log("🎉 All verification checks PASSED!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
