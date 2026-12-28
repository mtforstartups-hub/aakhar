import { getOrCacheDriveCoverWebp } from "../lib/gdrive";
import { getPublishedMagazines } from "../lib/payload-queries";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function cacheAllDriveCovers() {
  console.log("🖼️  Pre-caching Google Drive magazine covers as local WebP (480px & 800px)...");
  const mags = await getPublishedMagazines();
  const driveMags = mags.filter((m) => Boolean(m.driveCoverUrl));
  console.log(`Found ${driveMags.length} magazines with Google Drive cover links.`);

  let cached = 0;
  let failed = 0;

  for (const mag of driveMags) {
    try {
      const b480 = await getOrCacheDriveCoverWebp(mag.driveCoverUrl!, 480);
      const b800 = await getOrCacheDriveCoverWebp(mag.driveCoverUrl!, 800);
      cached++;
      console.log(
        `  ✓ [${cached + failed}/${driveMags.length}] ${mag.slug} (480w: ${Math.round(b480.byteLength / 1024)}KB, 800w: ${Math.round(b800.byteLength / 1024)}KB)`
      );
    } catch (err) {
      failed++;
      console.error(
        `  ✗ [${cached + failed}/${driveMags.length}] ${mag.slug}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
    await sleep(250);
  }

  console.log(`✅ Cover cache complete! Cached: ${cached}, Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

cacheAllDriveCovers()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Cover cache script failed:", err);
    process.exit(1);
  });
